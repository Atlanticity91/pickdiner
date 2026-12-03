import { StarRating } from '../components/StarRating'
import type { Rating } from '../types'
import styles from './VisitCard.module.css'

type VisitCardProps = {
  visitNumber: number
  date: string
  rating: Rating
  note?: string
}

export function VisitCard({ visitNumber, date, rating, note }: VisitCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <span className={styles.visitLabel}>{`Visit ${visitNumber}`}</span>
        <span className={styles.date}>{date}</span>
      </div>
      <div className={styles.rating}>
        <StarRating name="Visit rating" value={rating} readOnly />
      </div>
      {note && <p className={styles.note}>{note}</p>}
    </article>
  )
}
