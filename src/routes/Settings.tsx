import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CloudDownload, CloudUpload } from 'lucide-react'
import { strings } from '../strings'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { db } from '../db/db'
import { exportData, importData, validateImportFile } from '../features/backup/backup'
import styles from './Settings.module.css'

const BACKUP_STORAGE_KEY = 'pickdiner-last-backup'

const MAP_CACHE_NAME = 'pickdiner-map-v1'
const MAP_URL = '/map/paris.pmtiles'

function getLastBackup(): Date | null {
  if (typeof localStorage === 'undefined') {
    return null
  }

  const value = localStorage.getItem(BACKUP_STORAGE_KEY)

  if (!value) {
    return null
  }

  return new Date(value)
}

function setLastBackup(date: Date): void {
  if (typeof localStorage === 'undefined') {
    return
  }

  localStorage.setItem(BACKUP_STORAGE_KEY, date.toISOString())
}

function isStandalone(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }

  return (
    (navigator as unknown as { standalone?: boolean }).standalone === true ||
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches)
  )
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }

  const ua = navigator.userAgent

  return /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS|OPiOS/.test(ua)
}

export function Settings() {
  const visits = useLiveQuery(() => db.visits.toArray())

  const [lastBackup, setLastBackupState] = useState<Date | null>(null)
  const [needsBackupReminder, setNeedsBackupReminder] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [resetConfirm, setResetConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [offlineStatus, setOfflineStatus] = useState<
    'available' | 'downloading' | 'failed' | 'not-available'
  >('not-available')
  const [downloadProgress, setDownloadProgress] = useState(0)

  const visitCount = visits?.length ?? 0

  async function checkOfflineMap(): Promise<void> {
    if (!('caches' in window)) {
      setOfflineStatus('not-available')
      return
    }

    const cache = await caches.open(MAP_CACHE_NAME)
    const response = await cache.match(MAP_URL)

    if (response) {
      setOfflineStatus('available')
    } else {
      setOfflineStatus('not-available')
    }
  }

  // Check last backup on mount
  useEffect(() => {
    queueMicrotask(() => setLastBackupState(getLastBackup()))
  }, [])

  // Check offline map availability on mount
  useEffect(() => {
    queueMicrotask(() => checkOfflineMap())
  }, [])

  // Recompute backup reminder when data changes
  useEffect(() => {
    const now = Date.now()
    queueMicrotask(() =>
      setNeedsBackupReminder(
        visitCount > 0 && (!lastBackup || now - lastBackup.getTime() > 30 * 24 * 60 * 60 * 1000),
      ),
    )
  }, [lastBackup, visitCount])

  async function handleExport(): Promise<void> {
    setExporting(true)
    setImportError(null)

    try {
      const data = await exportData()
      const json = JSON.stringify(data, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          const file = new File([blob], strings.settings.exportFileName, {
            type: 'application/json',
          })
          await navigator.share({ files: [file], title: strings.appName })
          setLastBackup(new Date())
          setLastBackupState(new Date())
          return
        } catch {
          // Fall through to download
        }
      }

      const a = document.createElement('a')
      a.href = url
      a.download = strings.settings.exportFileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setLastBackup(new Date())
      setLastBackupState(new Date())
    } catch {
      setImportError('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  function handleImportFile(file: File): void {
    const reader = new FileReader()

    reader.onload = async () => {
      try {
        const raw = JSON.parse(reader.result as string)
        const validated = validateImportFile(raw)

        if (!validated.ok) {
          setImportError(validated.error)
          return
        }

        setShowImportDialog(true)
        // Store validated data temporarily - we use a ref-like approach
        ;(window as unknown as { __parisEatsImportData: unknown }).__parisEatsImportData =
          validated.data
      } catch {
        setImportError('That file could not be read as JSON.')
      }
    }

    reader.readAsText(file)
  }

  async function confirmImport(replace: boolean): Promise<void> {
    setImporting(true)
    setImportError(null)
    setShowImportDialog(false)

    try {
      const data = (
        window as unknown as {
          __parisEatsImportData: { ok: boolean; data: unknown } | null
        }
      ).__parisEatsImportData

      if (!data || !data.ok) {
        setImportError('No valid import data.')
        return
      }

      await importData(data.data as never, replace)

      if (!replace) {
        setLastBackup(new Date())
        setLastBackupState(new Date())
      }
    } catch {
      setImportError('Import failed. Please try again.')
    } finally {
      setImporting(false)
    }
  }

  async function handleReset(): Promise<void> {
    setResetting(true)

    try {
      await db.visits.clear()
      setResetConfirm(false)
    } catch {
      setImportError('Reset failed. Please try again.')
    } finally {
      setResetting(false)
    }
  }

  async function handleDownloadMap(): Promise<void> {
    setOfflineStatus('downloading')
    setDownloadProgress(0)

    try {
      const response = await fetch(MAP_URL)

      if (!response.ok) {
        throw new Error(`Server responded ${response.status}`)
      }

      const contentLength = response.headers.get('content-length')
      const totalSize = contentLength ? Number(contentLength) : 0
      const reader = response.body?.getReader()

      if (!reader) {
        throw new Error('No response body')
      }

      const cache = await caches.open(MAP_CACHE_NAME)
      let received = 0
      const chunks: BlobPart[] = []

      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          break
        }

        chunks.push(value)
        received += value.length

        if (totalSize > 0) {
          setDownloadProgress(Math.round((received / totalSize) * 100))
        }
      }

      const blob = new Blob(chunks)
      const headers = new Headers(response.headers)
      headers.set('content-length', String(blob.size))

      await cache.put(MAP_URL, new Response(blob, { headers }))
      setOfflineStatus('available')
      setDownloadProgress(100)
    } catch {
      setOfflineStatus('failed')
    }
  }

  const showInstallHelp = isIosSafari() && !isStandalone()

  return (
    <Card className={styles.card}>
      <header className={styles.header}>
        <h1 className={styles.title}>{strings.settings.title}</h1>
      </header>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Data</h2>

        <div className={styles.buttonRow}>
          <Button variant="secondary" fullWidth disabled={exporting} onClick={handleExport}>
            {exporting ? (
              'Exporting…'
            ) : (
              <>
                <CloudUpload size={18} strokeWidth={2} aria-hidden="true" />
                {strings.settings.exportData}
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            fullWidth
            disabled={importing}
            onClick={() => {
              setImportError(null)
              const input = document.getElementById('import-file') as HTMLInputElement | null
              input?.click()
            }}
          >
            {importing ? (
              'Importing…'
            ) : (
              <>
                <CloudDownload size={18} strokeWidth={2} aria-hidden="true" />
                {strings.settings.importData}
              </>
            )}
          </Button>
        </div>

        <input
          id="import-file"
          type="file"
          accept=".json"
          className={styles.fileInput}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              handleImportFile(file)
            }
          }}
          style={{ display: 'none' }}
        />

        {showImportDialog && (
          <div className={styles.dialog}>
            <p className={styles.dialogText}>
              Keep your existing restaurants and add the imported ones, or replace everything with
              the imported data?
            </p>
            <div className={styles.dialogButtons}>
              <Button
                variant="secondary"
                fullWidth
                disabled={importing}
                onClick={() => confirmImport(false)}
              >
                {importing ? 'Importing…' : 'Merge'}
              </Button>
              <Button
                variant="primary"
                fullWidth
                disabled={importing}
                onClick={() => confirmImport(true)}
              >
                {importing ? 'Importing…' : 'Replace'}
              </Button>
              <Button variant="secondary" fullWidth onClick={() => setShowImportDialog(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {importError && <p className={styles.error}>{importError}</p>}

        <div className={styles.backupInfo}>
          <span className={styles.backupLabel}>{strings.settings.lastBackup}</span>
          <span className={styles.backupValue}>
            {lastBackup ? lastBackup.toLocaleDateString() : strings.settings.neverBackedUp}
          </span>
        </div>

        {needsBackupReminder && (
          <div className={styles.reminderBanner}>{strings.settings.backupReminder}</div>
        )}
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Map</h2>

        <div className={styles.mapStatusRow}>
          <span className={styles.mapStatusLabel}>
            {offlineStatus === 'available'
              ? strings.settings.offlineAvailable
              : strings.settings.offlineDownload}
          </span>
          {offlineStatus === 'downloading' && (
            <span className={styles.mapProgress}>{downloadProgress}%</span>
          )}
        </div>

        {offlineStatus === 'not-available' || offlineStatus === 'failed' ? (
          <Button variant="secondary" fullWidth onClick={handleDownloadMap}>
            {offlineStatus === 'failed'
              ? strings.settings.offlineRetry
              : strings.settings.offlineDownload}
          </Button>
        ) : null}

        {offlineStatus === 'failed' && (
          <p className={styles.error}>{strings.settings.offlineFailed}</p>
        )}
      </div>

      {showInstallHelp && (
        <div className={`${styles.section} ${styles.installSection}`}>
          <h2 className={styles.sectionTitle}>{strings.settings.installHelp}</h2>
          <p className={styles.installText}>{strings.settings.installIos}</p>
        </div>
      )}

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Advanced</h2>

        <div className={styles.buttonRow}>
          <Button
            variant="secondary"
            fullWidth
            disabled={resetting}
            onClick={() => setResetConfirm(true)}
          >
            {strings.settings.resetProgress}
          </Button>
        </div>

        {resetConfirm && (
          <div className={styles.dialog}>
            <p className={styles.dialogText}>{strings.settings.resetConfirm}</p>
            <div className={styles.dialogButtons}>
              <Button variant="secondary" fullWidth onClick={() => setResetConfirm(false)}>
                Cancel
              </Button>
              <Button variant="primary" fullWidth disabled={resetting} onClick={handleReset}>
                {resetting ? 'Resetting…' : strings.settings.resetConfirmButton}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className={styles.section}>
        <p className={styles.versionText}>
          {strings.settings.appVersion}: {strings.settings.version}
        </p>
      </div>
    </Card>
  )
}
