import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ItemBox } from '../components/ItemBox'
import { strings } from '../strings'
import { Card } from '../components/Card'
import { Chip } from '../components/Chip'
import { Button } from '../components/Button'
import { db } from '../db/db'
import styles from './Pick.module.css'

type DistrictChip = { label: string; value: number }

export function Pick() {
  const [, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const allCuisines = useMemo(() => {
    if (!restaurants) {
      return []
    }
    const set = new Set<string>()
    for (const restaurant of restaurants) {
      for (const cuisine of restaurant.cuisines) {
        set.add(cuisine)
      }
    }
    return [...set].sort()
  }, [restaurants])

  const districts = useMemo<DistrictChip[]>(() => {
    return [...Array(20)]
      .map((_, i) => i + 1)
      .map((n) => ({
        label: n === 1 ? '1er' : `${n}e`,
        value: n,
      }))
  }, [])

  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(null)

  const doneIds = useMemo(() => new Set(visits?.map((v) => v.restaurantId) ?? []), [visits])

  const pendingFilters = useMemo(
    () => ({
      cuisines: selectedCuisines,
      district: selectedDistrict,
    }),
    [selectedCuisines, selectedDistrict],
  )

  const matchCount = useMemo(() => {
    if (!restaurants) {
      return 0
    }
    let count = 0
    for (const restaurant of restaurants) {
      if (doneIds.has(restaurant.id)) {
        continue
      }
      if (pendingFilters.cuisines.length > 0) {
        if (!restaurant.cuisines.some((c) => pendingFilters.cuisines.includes(c))) {
          continue
        }
      }
      if (
        pendingFilters.district !== null &&
        restaurant.arrondissement !== pendingFilters.district
      ) {
        continue
      }
      count += 1
    }
    return count
  }, [restaurants, doneIds, pendingFilters])

  const handleCuisineToggle = (cuisine: string) => {
    setSelectedCuisines((prev) => {
      if (prev.includes(cuisine)) {
        return prev.filter((c) => c !== cuisine)
      }
      return [...prev, cuisine]
    })
  }

  const handleDistrictSelect = (district: number | null) => {
    setSelectedDistrict(district)
  }

  const handleOpenBox = () => {
    if (matchCount === 0) {
      return
    }
    setSearchParams({
      cuisines: selectedCuisines.join(','),
      district: String(selectedDistrict ?? ''),
    })
    navigate('/pick/result')
  }

  const isAnyTypeSelected = selectedCuisines.length === 0
  const isAnyDistrictSelected = selectedDistrict === null

  return (
    <Card className={styles.card}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>{strings.screens.pick}</h1>
          <p className={styles.subtitle}>{"Tell the box what you're craving."}</p>
        </div>
        <ItemBox size="pick" onClick={() => {}} />
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{'Restaurant type'}</h2>
        <div className={styles.chipGrid}>
          <Chip
            selected={isAnyTypeSelected}
            onClick={() => (isAnyTypeSelected ? null : setSelectedCuisines([]))}
          >
            {strings.common.all}
          </Chip>
          {allCuisines.map((cuisine) => (
            <Chip
              key={cuisine}
              selected={selectedCuisines.includes(cuisine)}
              onClick={() => handleCuisineToggle(cuisine)}
            >
              {cuisine}
            </Chip>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{'Paris district'}</h2>
        <Chip
          selected={isAnyDistrictSelected}
          onClick={() => handleDistrictSelect(null)}
          className={styles.chipSquare}
        >
          {strings.common.all}
        </Chip>
        <div className={styles.districtGrid}>
          {districts.map((district) => (
            <Chip
              key={district.value}
              selected={selectedDistrict === district.value}
              onClick={() => handleDistrictSelect(district.value)}
              className={styles.chipSquare}
            >
              {district.label}
            </Chip>
          ))}
        </div>
      </section>

      <p className={styles.pickCount}>
        {`Picks from the ${matchCount} restaurants you haven\u2019t tried yet.`}
      </p>

      <Button variant="primary" fullWidth disabled={matchCount === 0} onClick={handleOpenBox}>
        {strings.home.openBox}
      </Button>
    </Card>
  )
}
