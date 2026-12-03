import styles from './ItemBox.module.css'

type ItemBoxSize = 'home' | 'pick' | 'opening'

type ItemBoxProps = {
  onClick?: () => void
  size?: ItemBoxSize
}

export function ItemBox({ onClick, size = 'home' }: ItemBoxProps) {
  const sizeClass =
    size === 'pick' ? styles.boxPick : size === 'opening' ? styles.boxOpening : styles.boxHome
  const markClass =
    size === 'pick' ? styles.markPick : size === 'opening' ? styles.markOpening : styles.markHome

  return (
    <button
      type="button"
      className={[styles.box, sizeClass].filter(Boolean).join(' ')}
      onClick={onClick}
      aria-label="Open the box"
    >
      <span className={markClass}>?</span>
    </button>
  )
}
