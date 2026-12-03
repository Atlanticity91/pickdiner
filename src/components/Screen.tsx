import type { ReactNode } from 'react'
import styles from './Screen.module.css'

type ScreenProps = {
  title?: string
  children?: ReactNode
}

export function Screen({ title, children }: ScreenProps) {
  return (
    <section className={styles.screen}>
      {title && <h1 className={styles.title}>{title}</h1>}
      {children}
    </section>
  )
}
