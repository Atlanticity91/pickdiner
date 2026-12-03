import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Calendar } from 'lucide-react'
import { useParams, useNavigate } from 'react-router-dom'
import { strings } from '../strings'
import { Card } from '../components/Card'
import { Chip } from '../components/Chip'
import { StarRating } from '../components/StarRating'
import { Button } from '../components/Button'
import { db } from '../db/db'
import { addVisit } from '../db/queries'
import type { Rating } from '../types'
import styles from './AddNote.module.css'

const TAGS = [
  strings.visitTags.wouldGoAgain,
  strings.visitTags.bookAhead,
  strings.visitTags.goodForGroups,
  strings.visitTags.skipNextTime,
]

export function AddNote() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const today = new Date().toISOString().split('T')[0]
  const [date, setDate] = useState(today)
  const [rating, setRating] = useState<Rating | undefined>(undefined)
  const [note, setNote] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const restaurant = useLiveQuery(() => (id ? db.restaurants.get(id) : undefined))

  if (!restaurant) {
    return null
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!rating) {
      setError('Please select a rating before saving.')
      return
    }

    setSaving(true)

    try {
      await addVisit({
        restaurantId: restaurant.id,
        date,
        rating,
        note: note.trim() || undefined,
        tags: selectedTags,
      })
      navigate(-1)
    } catch {
      setError('Could not save the note. Please try again.')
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
          onClick={() => navigate(-1)}
          aria-label={strings.common.close}
        >
          <ArrowLeft size={24} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className={styles.heading}>
          <h2 className={styles.title}>{'Add a note'}</h2>
          <p className={styles.subtitle}>
            {restaurant.name} · {strings.city} {formatArrondissement(restaurant.arrondissement)}
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className={styles.form} id="addNoteForm">
        <div className={styles.field}>
          <label className={styles.label}>Visit date</label>
          <div className={styles.dateCard}>
            <input
              className={styles.dateInput}
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
            <Calendar size={20} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>
            Rating <span className={styles.required}>*</span>
          </label>
          <div className={styles.ratingCard}>
            <StarRating name="Rating" value={rating} onChange={setRating} />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{'Note for future you'}</label>
          <textarea
            className={styles.textarea}
            placeholder="What to order, what to avoid, who to bring…"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>{'Tags'}</label>
          <div className={styles.tagChips}>
            {TAGS.map((tag) => (
              <Chip key={tag} selected={selectedTags.includes(tag)} onClick={() => toggleTag(tag)}>
                {tag}
              </Chip>
            ))}
          </div>
        </div>

        {error && <p className={styles.error}>{error}</p>}
      </form>

      <div className={styles.bottomSave}>
        <Button
          type="submit"
          form="addNoteForm"
          variant="primary"
          fullWidth
          disabled={!rating || saving}
        >
          {saving ? 'Saving…' : 'Save note'}
        </Button>
      </div>
    </Card>
  )
}

import { formatArrondissement } from '../utils/format'
