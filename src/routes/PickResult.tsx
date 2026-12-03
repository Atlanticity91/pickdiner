import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { strings } from '../strings'
import { Button } from '../components/Button'
import { BoxOpening } from '../features/pick/BoxOpening'
import { pickRestaurant } from '../features/pick/pickRestaurant'
import { db } from '../db/db'
import { formatArrondissement, formatPrice } from '../utils/format'
import styles from './PickResult.module.css'

export function PickResult() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const filtersRaw = useMemo(
    () => ({
      cuisines: (searchParams.get('cuisines') ?? '').split(',').filter(Boolean),
      district: searchParams.get('district') ? Number(searchParams.get('district')) : null,
    }),
    [searchParams],
  )

  const [picked, setPicked] = useState<ReturnType<typeof pickRestaurant> | null>(null)
  const [animationDone, setAnimationDone] = useState(false)
  const [spinning, setSpinning] = useState(false)

  const runPick = useCallback(() => {
    if (!restaurants) {
      return
    }
    const result = pickRestaurant(restaurants, visits ?? [], filtersRaw)
    setPicked(result)
    setAnimationDone(false)
    setSpinning(true)
  }, [restaurants, visits, filtersRaw])

  useEffect(() => {
    queueMicrotask(() => runPick())
  }, [runPick])

  const handleSpinAgain = () => {
    runPick()
  }

  const handleViewDetails = () => {
    if (picked) {
      navigate(`/restaurant/${picked.id}?from=pick`)
    }
  }

  const hasNoMatch = animationDone && picked === null && restaurants && visits !== undefined

  if (!restaurants || visits === undefined) {
    return null
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>{strings.screens.pick}</h1>
      </header>

      {hasNoMatch ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>{'Nothing left to try with these filters'}</p>
          <Button variant="secondary" fullWidth onClick={() => navigate(-1)}>
            {strings.common.all}
          </Button>
        </div>
      ) : (
        <>
          <div className={styles.animationWrapper}>
            <BoxOpening
              onComplete={() => {
                setAnimationDone(true)
                setSpinning(false)
              }}
            />
          </div>

          {animationDone && picked ? (
            <div className={styles.resultCard}>
              <div className={styles.cardContent}>
                {picked.photo ? (
                  <img
                    className={styles.resultPhoto}
                    src={URL.createObjectURL(picked.photo)}
                    alt=""
                  />
                ) : (
                  <div className={styles.resultPhotoFallback}>
                    <span style={{ fontSize: 48 }}>🍽️</span>
                  </div>
                )}
                <div className={styles.resultInfo}>
                  <div className={styles.resultSubtitle}>
                    Paris {formatArrondissement(picked.arrondissement)} ·{' '}
                    {picked.cuisines.join(' · ')} · {formatPrice(picked.priceLevel)}
                  </div>
                  <h2 className={styles.resultName}>{picked.name}</h2>
                </div>
                <div className={styles.resultButtons}>
                  <Button variant="primary" fullWidth onClick={handleViewDetails}>
                    {strings.home.viewDetails}
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    disabled={spinning}
                    onClick={handleSpinAgain}
                  >
                    {spinning ? 'Spinning…' : 'Spin again'}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
