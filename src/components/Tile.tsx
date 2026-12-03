import { useEffect, useRef } from 'react'
import type { Restaurant } from '../types'
import styles from './Tile.module.css'

const tileGradients = [
  'var(--tile-gradient-1)',
  'var(--tile-gradient-2)',
  'var(--tile-gradient-3)',
  'var(--tile-gradient-4)',
  'var(--tile-gradient-5)',
  'var(--tile-gradient-6)',
]

/** Choose a stable gradient from the restaurant's id. */
function gradientFor(restaurant: Restaurant): string {
  let hash = 0

  for (let i = 0; i < restaurant.id.length; i += 1) {
    hash = (hash << 5) - hash + restaurant.id.charCodeAt(i)
  }

  return tileGradients[Math.abs(hash) % tileGradients.length]
}

type TileProps = {
  restaurant: Restaurant
  done: boolean
  width?: number
  height?: number
  showCaption?: boolean
}

export function Tile({ restaurant, done, width = 96, height = 96, showCaption = true }: TileProps) {
  const fallback = gradientFor(restaurant)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }

    if (restaurant.photo && imgRef.current) {
      const url = URL.createObjectURL(restaurant.photo)
      objectUrlRef.current = url
      imgRef.current.src = url
    }

    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [restaurant.photo])

  return (
    <figure className={styles.tileWrapper}>
      <div className={styles.tile} style={{ width, height }} aria-hidden="true">
        {restaurant.photo ? (
          <img
            ref={imgRef}
            className={`${styles.photo} ${!done ? styles.grayscale : ''}`}
            alt=""
            width={width}
            height={height}
          />
        ) : (
          <div className={styles.fallback} style={{ background: fallback }} />
        )}
        {!done && <div className={styles.emptyCircle} />}
        {done && <div className={styles.check} />}
      </div>
      {showCaption && <figcaption className={styles.caption}>{restaurant.name}</figcaption>}
    </figure>
  )
}
