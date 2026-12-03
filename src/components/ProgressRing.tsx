import styles from './ProgressRing.module.css'

type ProgressRingProps = {
  percentage: number
  label: string
}

export function ProgressRing({ percentage, label }: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage))
  const pct = `${(clamped / 100) * 360}deg`

  return (
    <div
      className={styles.ring}
      style={{ '--pct': pct } as React.CSSProperties}
      role="img"
      aria-label={label}
    >
      <span className={styles.value}>{clamped}%</span>
    </div>
  )
}
