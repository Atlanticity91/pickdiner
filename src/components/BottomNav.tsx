import { Home, Images, Map, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { strings } from '../strings'
import styles from './BottomNav.module.css'

const items = [
  { to: '/', label: strings.nav.home, icon: Home, end: true },
  { to: '/gallery', label: strings.nav.gallery, icon: Images, end: false },
  { to: '/map', label: strings.nav.map, icon: Map, end: false },
  { to: '/settings', label: strings.nav.settings, icon: Settings, end: false },
]

export function BottomNav() {
  return (
    <nav className={styles.nav} aria-label={strings.nav.label}>
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => (isActive ? `${styles.item} ${styles.active}` : styles.item)}
        >
          <Icon size={24} strokeWidth={2} aria-hidden="true" />
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
