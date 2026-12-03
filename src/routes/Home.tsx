import { useLiveQuery } from 'dexie-react-hooks'
import { ForkKnife } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { strings } from '../strings'
import { Card } from '../components/Card'
import { ItemBox } from '../components/ItemBox'
import { ProgressRing } from '../components/ProgressRing'
import { Screen } from '../components/Screen'
import { Tile } from '../components/Tile'
import { db } from '../db/db'
import { getProgress, getRecentlyVisited } from '../db/selectors'
import styles from './Home.module.css'

export function Home() {
  const navigate = useNavigate()
  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const progress = restaurants ? getProgress(restaurants, visits ?? []) : null
  const recentlyVisited = restaurants && visits ? getRecentlyVisited(restaurants, visits, 2) : []

  return (
    <Screen>
      <header className={styles.header}>
        <div className={styles.logo}>
          <ForkKnife size={40} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className={styles.heading}>
          <h1 className={styles.title}>{strings.appName}</h1>
          <p className={styles.tagline}>{strings.tagline}</p>
        </div>
      </header>

      <Card className={styles.progressCard}>
        <ProgressRing percentage={progress?.percentage ?? 0} label={strings.home.restaurantsDone} />
        <div className={styles.progressStats}>
          <div className={styles.progressStat}>
            <p className={styles.progressLabel}>{strings.home.restaurantsDone}</p>
            <p className={styles.progressCount}>
              {progress?.done ?? 0} / {progress?.total ?? 0}
            </p>
          </div>
          <div className={styles.progressStat}>
            <p className={styles.progressLabel}>{strings.home.stillToTry}</p>
            <p className={styles.progressCount}>{progress?.total ?? 0 - (progress?.done ?? 0)}</p>
          </div>
        </div>
      </Card>

      <Card className={styles.itemBoxCard}>
        <div className={styles.itemBoxContent}>
          <ItemBox size="home" onClick={() => navigate('/pick')} />
          <div className={styles.itemBoxText}>
            <h2 className={styles.itemBoxTitle}>{strings.home.pickTitle}</h2>
            <p className={styles.itemBoxTextBody}>{strings.home.pickText}</p>
          </div>
          <button type="button" className={styles.openBox} onClick={() => navigate('/pick')}>
            {strings.home.openBox}
          </button>
        </div>
      </Card>

      <section className={styles.recentlyVisited}>
        <h2 className={styles.sectionTitle}>{strings.home.recentlyVisited}</h2>
        {recentlyVisited.length === 0 ? (
          <p className={styles.noVisits}>{strings.home.noVisits}</p>
        ) : (
          <div className={styles.visitedList}>
            {recentlyVisited.map((restaurant) => (
              <button
                key={restaurant.id}
                type="button"
                className={styles.visitedCard}
                onClick={() => navigate(`/restaurant/${restaurant.id}`)}
              >
                <div className={styles.cardImage}>
                  <Tile
                    restaurant={restaurant}
                    done={true}
                    width={64}
                    height={64}
                    showCaption={false}
                  />
                </div>
                <div className={styles.visitedInfo}>
                  <div className={styles.visitedName}>{restaurant.name}</div>
                </div>
                <div className={styles.check} />
              </button>
            ))}
          </div>
        )}
      </section>
    </Screen>
  )
}
