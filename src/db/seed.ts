import { format, subDays } from 'date-fns'
import { strings } from '../strings'
import type { NewRestaurant } from '../types'
import { db } from './db'
import { addRestaurant, addVisit } from './queries'

function daysAgo(days: number): string {
  return format(subDays(new Date(), days), 'yyyy-MM-dd')
}

/**
 * Development-only sample list, so the screens are never empty while building.
 * Names are prefixed "Sample" and the places are fictional: never treat these
 * addresses or coordinates as real.
 */
const sampleRestaurants: NewRestaurant[] = [
  {
    name: 'Sample Bistro',
    arrondissement: 6,
    cuisines: ['Bistro'],
    priceLevel: 2,
    latitude: 48.8534,
    longitude: 2.3338,
  },
  {
    name: 'Sample Ramen Bar',
    arrondissement: 1,
    cuisines: ['Japanese'],
    priceLevel: 2,
    latitude: 48.8624,
    longitude: 2.3448,
  },
  {
    name: 'Sample Bakery',
    arrondissement: 11,
    cuisines: ['Bakery'],
    priceLevel: 1,
    latitude: 48.8581,
    longitude: 2.3801,
  },
  {
    name: 'Sample Seafood',
    arrondissement: 18,
    cuisines: ['Seafood'],
    priceLevel: 3,
    latitude: 48.8862,
    longitude: 2.3437,
  },
  {
    name: 'Sample Wine Bar',
    arrondissement: 3,
    cuisines: ['Wine bar'],
    priceLevel: 2,
  },
  {
    name: 'Sample Creperie',
    arrondissement: 20,
    cuisines: ['Creperie'],
    priceLevel: 1,
    latitude: 48.8643,
    longitude: 2.3982,
  },
]

/**
 * Fills an empty database with the sample list. Safe to call more than once:
 * it does nothing when restaurants already exist.
 */
export async function seedDevelopmentData(): Promise<void> {
  if ((await db.restaurants.count()) > 0) {
    return
  }

  const [bistro, ramen] = await Promise.all(
    sampleRestaurants.map((restaurant) => addRestaurant(restaurant)),
  )

  if (!bistro || !ramen) {
    return
  }

  await addVisit({
    restaurantId: bistro.id,
    date: daysAgo(6),
    rating: 5,
    note: 'Sample note: the seasonal menu is worth the trip.',
    tags: [strings.visitTags.wouldGoAgain, strings.visitTags.bookAhead],
  })

  await addVisit({
    restaurantId: bistro.id,
    date: daysAgo(40),
    rating: 4,
    note: 'Sample note: busy on weekends, go early.',
    tags: [strings.visitTags.goodForGroups],
  })

  await addVisit({
    restaurantId: ramen.id,
    date: daysAgo(12),
    rating: 4,
    note: 'Sample note: order the spicy broth.',
    tags: [strings.visitTags.wouldGoAgain],
  })
}

/** Only seeds in development. Production starts with an empty list. */
export async function seedIfEmpty(): Promise<void> {
  if (!import.meta.env.DEV) {
    return
  }

  await seedDevelopmentData()
}
