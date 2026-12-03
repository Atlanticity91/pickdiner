import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Search } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { formatArrondissement } from '../utils/format'
import { strings } from '../strings'
import { Chip } from '../components/Chip'
import { Button } from '../components/Button'
import { Screen } from '../components/Screen'
import { Tile } from '../components/Tile'
import { db } from '../db/db'
import { getDoneRestaurants, getProgress } from '../db/selectors'
import styles from './Gallery.module.css'

type Filter = 'all' | 'done' | 'todo'

export function Gallery() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const filter = (searchParams.get('filter') as Filter) ?? 'all'
  const search = searchParams.get('search') ?? ''

  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const progress = restaurants ? getProgress(restaurants, visits ?? []) : null

  let filtered = restaurants ?? []
  if (search) {
    const term = search.toLowerCase()
    filtered = filtered.filter(
      (restaurant) =>
        restaurant.name.toLowerCase().includes(term) ||
        restaurant.arrondissement.toString().includes(term),
    )
  }
  if (filter === 'done') {
    filtered = getDoneRestaurants(filtered, visits ?? [])
  } else if (filter === 'todo') {
    const doneIds = new Set((visits ?? []).map((visit) => visit.restaurantId))
    filtered = filtered.filter((restaurant) => !doneIds.has(restaurant.id))
  }

  const handleFilterChange = (next: Filter) => {
    setSearchParams({ filter: next, search })
  }

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchParams({ filter, search: event.target.value })
  }

  const handleAddRestaurant = () => {
    navigate('/gallery/add')
  }

  const handleRestaurantClick = (id: string) => {
    navigate(`/restaurant/${id}`)
  }

  return (
    <Screen>
      <header className={styles.header}>
        <div className={styles.searchBar}>
          <Search size={24} strokeWidth={2} aria-hidden="true" />
          <input
            className={styles.searchInput}
            type="search"
            placeholder={strings.gallery.searchPlaceholder}
            value={search}
            onChange={handleSearch}
            aria-label={strings.gallery.searchLabel}
          />
        </div>
        <Button variant="secondary" fullWidth onClick={handleAddRestaurant}>
          <Plus size={20} strokeWidth={2} aria-hidden="true" />
          {strings.gallery.addRestaurant}
        </Button>
      </header>

      <div className={styles.progressLine}>
        <span className={styles.progressDone}>
          {progress?.done ?? 0} / {progress?.total ?? 0} {strings.gallery.doneLabel}
        </span>
        <span className={styles.progressAll}>All arrondissements</span>
      </div>
      <div className={styles.progressBar}>
        <div
          className={styles.progressFill}
          style={{
            width: `${progress?.percentage ?? 0}%`,
          }}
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

      <div className={styles.grid}>
        {filtered.length === 0 ? (
          <p className={styles.empty}>
            {restaurants && restaurants.length > 0
              ? strings.gallery.emptyFiltered
              : strings.gallery.emptyList}
          </p>
        ) : (
          filtered.map((restaurant) => {
            const done = visits ? visits.some((v) => v.restaurantId === restaurant.id) : false
            return (
              <button
                key={restaurant.id}
                type="button"
                className={styles.card}
                onClick={() => handleRestaurantClick(restaurant.id)}
              >
                <div className={styles.cardImage}>
                  <Tile
                    restaurant={restaurant}
                    done={done}
                    width={72}
                    height={72}
                    showCaption={false}
                  />
                </div>
                <div className={styles.info}>
                  <div className={styles.name}>{restaurant.name}</div>
                  <div className={styles.location}>
                    {strings.city} {formatArrondissement(restaurant.arrondissement)}
                  </div>
                </div>
                {!done ? (
                  <div className={styles.emptyCircle} />
                ) : (
                  <div className={styles.check} />
                )}
              </button>
            )
          })
        )}
      </div>
    </Screen>
  )
}
