import type { ComponentPropsWithoutRef } from 'react'
import styles from './Chip.module.css'

type ChipProps = ComponentPropsWithoutRef<'button'> & {
  selected?: boolean
}

export function Chip({ selected = false, className, type = 'button', ...rest }: ChipProps) {
  const classes = [styles.chip, selected ? styles.selected : '', className]
    .filter(Boolean)
    .join(' ')

  return <button type={type} className={classes} aria-pressed={selected} {...rest} />
}
