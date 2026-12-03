import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, ForkKnife, Share2 } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { strings } from '../strings'
import { Chip } from '../components/Chip'
import { StarRating } from '../components/StarRating'
import { Button } from '../components/Button'
import { VisitCard } from '../components/VisitCard'
import { restaurantShareText, shareText } from '../utils/share'
import { db } from '../db/db'
import { getAverageRating, getVisitsForRestaurant, isDone } from '../db/selectors'
import { formatArrondissement, formatPrice } from '../utils/format'
import type { Rating } from '../types'
import styles from './RestaurantDetail.module.css'

export function RestaurantDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [shareConfirmation, setShareConfirmation] = useState<string | null>(null)

  const restaurant = useLiveQuery(() => (id ? db.restaurants.get(id) : undefined))
  const visits = useLiveQuery(() =>
    id ? db.visits.where('restaurantId').equals(id).toArray() : [],
  )

  if (!restaurant) {
    return null
  }

  const done = isDone(restaurant.id, visits ?? [])
  const averageRating = visits ? getAverageRating(visits) : null
  const visitCount = visits?.length ?? 0

  const handleShare = async () => {
    const text = restaurantShareText(restaurant.name, restaurant.address)
    await shareText(text)
    setShareConfirmation('Copied to clipboard')
    setTimeout(() => setShareConfirmation(null), 2000)
  }

  return (
    <>
      <div className={styles.hero}>
        {restaurant.photo ? (
          <img className={styles.heroImage} src={URL.createObjectURL(restaurant.photo)} alt="" />
        ) : (
          <div className={styles.heroFallback}>
            <ForkKnife size={48} strokeWidth={2} aria-hidden="true" />
          </div>
        )}
        <button
          type="button"
          className={styles.back}
          onClick={() => {
            if (searchParams.get('from') === 'pick') {
              navigate('/')
            } else {
              navigate(-1)
            }
          }}
          aria-label="Back"
        >
          <ArrowLeft size={24} strokeWidth={2} aria-hidden="true" />
        </button>
        <button type="button" className={styles.share} onClick={handleShare} aria-label="Share">
          <Share2 size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.sheet}>
        <div className={styles.sheetContent}>
          <div className={styles.subtitle}>
            {restaurant.address ? (
              <>
                Paris {formatArrondissement(restaurant.arrondissement)} · {restaurant.address}
              </>
            ) : (
              <>Paris {formatArrondissement(restaurant.arrondissement)}</>
            )}
          </div>

          <div className={styles.titleRow}>
            <h1 className={styles.name}>{restaurant.name}</h1>
            {done && <span className={styles.donePill}>{strings.common.done}</span>}
          </div>

          <div className={styles.ratingRow}>
            <StarRating
              name="Average rating"
              value={averageRating ? (averageRating as Rating) : undefined}
              readOnly
            />
            <span className={styles.averageText}>{averageRating?.toFixed(1) ?? '—'}</span>
            <span className={styles.visitCountText}>
              {visitCount} {visitCount === 1 ? 'visit' : 'visits'}
            </span>
          </div>

          <div className={styles.chips}>
            {restaurant.cuisines.map((cuisine: string) => (
              <Chip key={cuisine}>{cuisine}</Chip>
            ))}
            <Chip>{formatPrice(restaurant.priceLevel)}</Chip>
          </div>

          {restaurant.description && <p className={styles.description}>{restaurant.description}</p>}

          <section className={styles.notesSection}>
            <div className={styles.notesHeader}>
              <h2 className={styles.notesTitle}>Visit notes</h2>
              <span className={styles.notesCount}>
                {visitCount} {visitCount === 1 ? 'visit' : 'visits'}
              </span>
            </div>
            {visitCount === 0 ? (
              <p className={styles.emptyNotes}>No visits yet. Add your first note after you go.</p>
            ) : (
              <div className={styles.notesList}>
                {[...getVisitsForRestaurant(visits ?? [], restaurant.id)].map((visit, index) => (
                  <VisitCard
                    key={visit.id}
                    visitNumber={index + 1}
                    date={visit.date}
                    rating={visit.rating}
                    note={visit.note}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className={styles.bottomBar}>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate(`/map?focus=${restaurant.id}`)}
          >
            View on map
          </Button>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate(`/restaurant/${restaurant.id}/note`)}
          >
            + Add note
          </Button>
        </div>
      </div>

      {shareConfirmation && <div className={styles.shareConfirmation}>{shareConfirmation}</div>}
    </>
  )
}
