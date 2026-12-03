import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './BoxOpening.module.css'

const WOBBLE_MS = 1900
const SETTLE_MS = 2200
const BURST_MS = 2500
const REVEAL_MS = 3400

// Colours from the item box gradient, used for the confetti squares.
const CONFETTI_COLOURS = ['#FF6B6B', '#FFB347', '#FFE66D', '#5BD6A0', '#4DA3FF', '#B36BFF']

// Preset offsets for the confetti squares (relative to the box centre).
const CONFETTI_OFFSETS = [
  { x: -40, y: -60 },
  { x: -20, y: -80 },
  { x: 0, y: -90 },
  { x: 20, y: -80 },
  { x: 40, y: -60 },
  { x: -60, y: -10 },
  { x: 60, y: -10 },
  { x: -50, y: 40 },
  { x: 0, y: 50 },
  { x: 50, y: 40 },
]

type Phase = 'idle' | 'wobble' | 'settle' | 'burst' | 'reveal'

type BoxOpeningProps = {
  onComplete: () => void
}

export function BoxOpening({ onComplete }: BoxOpeningProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const advance = useCallback((next: Phase, delayMs: number) => {
    timerRef.current = setTimeout(() => {
      setPhase(next)
    }, delayMs)
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      queueMicrotask(() => setPhase('reveal'))
      timerRef.current = setTimeout(() => {
        onComplete()
      }, REVEAL_MS)
      return
    }

    queueMicrotask(() => setPhase('wobble'))
    advance('settle', WOBBLE_MS)
    advance('burst', SETTLE_MS)
    advance('reveal', BURST_MS)
    advance('idle', REVEAL_MS)

    // Optional haptic feedback at the burst.
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      void navigator.vibrate?.(20)
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [advance, onComplete, reducedMotion])

  useEffect(() => {
    if (phase === 'idle') {
      onComplete()
    }
  }, [phase, onComplete])

  return (
    <div className={styles.container}>
      <div className={styles.label}>
        {phase === 'reveal' || phase === 'idle' ? 'Your next table is…' : 'Opening the box…'}
      </div>

      <div className={styles.boxWrapper}>
        <div
          className={[
            styles.box,
            phase === 'wobble' && styles.boxWobble,
            phase === 'settle' && styles.boxSettle,
            phase === 'burst' && styles.boxBurst,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          <span className={styles.mark}>?</span>
        </div>

        {phase === 'burst' && <div className={styles.flash} />}

        {phase === 'burst' &&
          CONFETTI_OFFSETS.map((offset, index) => (
            <div
              key={index}
              className={styles.confetti}
              style={
                {
                  '--x': `${offset.x}px`,
                  '--y': `${offset.y}px`,
                  '--color': CONFETTI_COLOURS[index % CONFETTI_COLOURS.length],
                } as React.CSSProperties
              }
            />
          ))}
      </div>

      {phase === 'reveal' && (
        <div className={styles.revealCard}>
          <div className={styles.revealPlaceholder} />
        </div>
      )}
    </div>
  )
}
