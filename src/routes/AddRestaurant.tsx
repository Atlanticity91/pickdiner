import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { formatArrondissement, formatPrice } from '../utils/format'
import { strings } from '../strings'
import { Card } from '../components/Card'
import { Chip } from '../components/Chip'
import { Button } from '../components/Button'
import { MapView } from '../components/MapView'
import { addRestaurant } from '../db/queries'
import type { NewRestaurant } from '../types'
import styles from './AddRestaurant.module.css'

const PRICE_LEVELS: (1 | 2 | 3)[] = [1, 2, 3]

export function AddRestaurant() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [arrondissement, setArrondissement] = useState<string>('')
  const [cuisines, setCuisines] = useState<string[]>([])
  const [cuisineInput, setCuisineInput] = useState('')
  const [priceLevel, setPriceLevel] = useState<number | null>(null)
  const [address, setAddress] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCuisineInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setCuisineInput(event.target.value)
  }

  const handleCuisineInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      const value = cuisineInput.trim()
      if (value && !cuisines.includes(value)) {
        setCuisines([...cuisines, value])
        setCuisineInput('')
      }
    }
  }

  const removeCuisine = (cuisine: string) => {
    setCuisines(cuisines.filter((c) => c !== cuisine))
  }

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    if (!file) {
      return
    }

    try {
      setPhoto(file)
      setPhotoPreview(URL.createObjectURL(file))
    } catch {
      setError(strings.addRestaurant.photoError)
    }
  }

  const removePhoto = () => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview)
    }
    setPhoto(null)
    setPhotoPreview(null)
  }

  const handleLocationPick = ({ lng, lat }: { lng: number; lat: number }) => {
    setLongitude(lng)
    setLatitude(lat)
  }

  const clearLocation = () => {
    setLatitude(null)
    setLongitude(null)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError(strings.addRestaurant.nameRequired)
      return
    }

    if (arrondissement === '') {
      setError('Please select an arrondissement.')
      return
    }

    if (priceLevel === null) {
      setError('Please select a price level.')
      return
    }

    setSaving(true)

    try {
      let photoBlob: Blob | undefined
      if (photo) {
        const { resizeImageFile } = await import('../utils/image')
        photoBlob = await resizeImageFile(photo)
      }

      const input: NewRestaurant = {
        name: name.trim(),
        arrondissement: Number(arrondissement),
        cuisines,
        priceLevel: priceLevel as 1 | 2 | 3,
        address: address.trim() || undefined,
        latitude: latitude ?? undefined,
        longitude: longitude ?? undefined,
        photo: photoBlob,
      }

      await addRestaurant(input)
      navigate('/')
    } catch {
      setError(strings.addRestaurant.saveError)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className={styles.card}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.close}
          onClick={() => navigate('/')}
          aria-label={strings.common.close}
        >
          <X size={24} strokeWidth={2} aria-hidden="true" />
        </button>
        <h2 className={styles.title}>{strings.addRestaurant.title}</h2>
      </header>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.name}</label>
          <input
            className={styles.input}
            type="text"
            placeholder={strings.addRestaurant.namePlaceholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.arrondissement}</label>
          <select
            className={styles.select}
            value={arrondissement}
            onChange={(event) => setArrondissement(event.target.value)}
          >
            <option value="">{strings.common.all}</option>
            {[...Array(20)]
              .map((_, i) => i + 1)
              .map((n) => (
                <option key={n} value={String(n)}>
                  {formatArrondissement(n)}
                </option>
              ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.cuisines}</label>
          <div className={styles.cuisines}>
            <div className={styles.cuisineChips}>
              {cuisines.map((cuisine) => (
                <Chip key={cuisine} selected onClick={() => removeCuisine(cuisine)}>
                  {cuisine}
                  <button
                    type="button"
                    className={styles.removeChip}
                    onClick={() => removeCuisine(cuisine)}
                    aria-label={`Remove ${cuisine}`}
                  >
                    <X size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </Chip>
              ))}
              <div className={styles.cuisineInputWrapper}>
                <input
                  className={styles.cuisineInput}
                  type="text"
                  placeholder={strings.addRestaurant.cuisinesPlaceholder}
                  value={cuisineInput}
                  onChange={handleCuisineInputChange}
                  onKeyDown={handleCuisineInputKeyDown}
                />
              </div>
            </div>
            <p className={styles.hint}>{strings.addRestaurant.cuisinesHint}</p>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.price}</label>
          <div className={styles.priceChips}>
            {PRICE_LEVELS.map((level) => (
              <Chip
                key={level}
                selected={priceLevel === level}
                onClick={() => setPriceLevel(level)}
              >
                {formatPrice(level)}
              </Chip>
            ))}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.address}</label>
          <input
            className={styles.input}
            type="text"
            placeholder={strings.addRestaurant.addressPlaceholder}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.photo}</label>
          <div className={styles.photoArea}>
            {photoPreview ? (
              <div className={styles.photoPreview}>
                <img className={styles.photoImage} src={photoPreview} alt="" />
                <button
                  type="button"
                  className={styles.removePhoto}
                  onClick={removePhoto}
                  aria-label={strings.addRestaurant.removePhoto}
                >
                  <X size={20} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={styles.addPhoto}
                onClick={() => {
                  const input = document.getElementById('photo-input') as HTMLInputElement | null
                  input?.click()
                }}
              >
                {strings.addRestaurant.addPhoto}
              </button>
            )}
            <input
              id="photo-input"
              className={styles.fileInput}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              aria-label={strings.addRestaurant.photo}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{strings.addRestaurant.location}</label>
          <p className={styles.hint}>{strings.addRestaurant.locationHint}</p>
          <div className={styles.mapWrapper}>
            <MapView
              longitude={longitude ?? 2.3522}
              latitude={latitude ?? 48.8566}
              zoom={13}
              onLocationPick={handleLocationPick}
              selectedLocation={
                latitude !== null && longitude !== null
                  ? { lng: longitude, lat: latitude }
                  : undefined
              }
            />
          </div>
          {latitude !== null && longitude !== null && (
            <div className={styles.locationInfo}>
              <span>
                {latitude.toFixed(4)}, {longitude.toFixed(4)}
              </span>
              <button
                type="button"
                className={styles.clearLocation}
                onClick={clearLocation}
                aria-label={strings.addRestaurant.locationClear}
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <Button type="submit" variant="primary" fullWidth disabled={saving}>
          {saving ? strings.addRestaurant.saving : strings.addRestaurant.save}
        </Button>
      </form>
    </Card>
  )
}
