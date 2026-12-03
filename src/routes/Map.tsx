import { useSearchParams, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { strings } from '../strings'
import { Chip } from '../components/Chip'
import { MapView } from '../components/MapView'
import styles from './Map.module.css'

type Filter = 'all' | 'done' | 'todo'

export function Map() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const filter = (searchParams.get('filter') as Filter) ?? 'all'
  const search = searchParams.get('search') ?? ''
  const focusId = searchParams.get('focus') ?? null

  const handleFilterChange = (next: Filter) => {
    const params: Record<string, string | string[]> = { filter: next, search }
    if (focusId) {
      params.focus = focusId
    }
    setSearchParams(params)
  }

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    const params: Record<string, string | string[]> = { filter, search: event.target.value }
    if (focusId) {
      params.focus = focusId
    }
    setSearchParams(params)
  }

  const handleRestaurantSelect = (restaurantId: string | null) => {
    if (restaurantId) {
      navigate(`/restaurant/${restaurantId}`)
    } else {
      setSearchParams({ filter, search })
    }
  }

  return (
    <div className={styles.mapScreen}>
      <div className={styles.searchBar}>
        <Search size={18} strokeWidth={1.5} aria-hidden="true" />
        <input
          className={styles.searchInput}
          type="search"
          placeholder={strings.gallery.searchPlaceholder}
          value={search}
          onChange={handleSearch}
          aria-label={strings.gallery.searchLabel}
        />
      </div>

      <div className={styles.filters}>
        <Chip selected={filter === 'all'} onClick={() => handleFilterChange('all')}>
          {strings.common.all}
        </Chip>
        <Chip selected={filter === 'done'} onClick={() => handleFilterChange('done')}>
          {strings.common.done}
        </Chip>
        <Chip selected={filter === 'todo'} onClick={() => handleFilterChange('todo')}>
          {strings.common.toTry}
        </Chip>
      </div>

      <div className={styles.mapArea}>
        <MapView filter={filter} focusId={focusId} onRestaurantSelect={handleRestaurantSelect} />
      </div>
    </div>
  )
}
