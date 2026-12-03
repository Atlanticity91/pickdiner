import type { Rating } from '../types'
import styles from './StarRating.module.css'

type StarRatingProps = {
  name: string
  value?: Rating
  readOnly?: boolean
  /** Tapping the already-selected star again clears the rating. Defaults to true. */
  clearable?: boolean
  onChange?: (value: Rating | undefined) => void
}

export function StarRating({
  name,
  value,
  readOnly = false,
  clearable = true,
  onChange,
}: StarRatingProps) {
  return (
    <div className={styles.container} role="radiogroup" aria-label={name}>
      {[5, 4, 3, 2, 1].map((rating) => (
        <button
          key={rating}
          type="button"
          className={styles.star}
          aria-label={`${rating} stars`}
          aria-checked={value === rating}
          disabled={readOnly}
          onClick={() => {
            if (readOnly) return
            if (clearable && value === rating) {
              onChange?.(undefined)
            } else {
              onChange?.(rating as Rating)
            }
          }}
        >
          ★
        </button>
      ))}
    </div>
  )
}
