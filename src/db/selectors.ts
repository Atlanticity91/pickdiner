import type { Restaurant, Visit } from '../types'

export type Progress = {
  done: number
  total: number
  percentage: number
}

/** Newest visit first. Ties on the visit date fall back to the record creation time. */
export function compareVisitsNewestFirst(a: Visit, b: Visit): number {
  if (a.date !== b.date) {
    return a.date < b.date ? 1 : -1
  }
  return b.createdAt - a.createdAt
}

export function getVisitsForRestaurant(visits: Visit[], restaurantId: string): Visit[] {
  return visits
    .filter((visit) => visit.restaurantId === restaurantId)
    .sort(compareVisitsNewestFirst)
}

export function isDone(restaurantId: string, visits: Visit[]): boolean {
  return visits.some((visit) => visit.restaurantId === restaurantId)
}

export function getDoneRestaurants(restaurants: Restaurant[], visits: Visit[]): Restaurant[] {
  const doneIds = new Set(visits.map((visit) => visit.restaurantId))
  return restaurants.filter((restaurant) => doneIds.has(restaurant.id))
}

export function getProgress(restaurants: Restaurant[], visits: Visit[]): Progress {
  const total = restaurants.length
  const done = getDoneRestaurants(restaurants, visits).length
  const percentage = total === 0 ? 0 : Math.round((done / total) * 100)

  return { done, total, percentage }
}

/** Mean of one restaurant's visit ratings, rounded to one decimal. Null when there are no visits. */
export function getAverageRating(visits: Visit[]): number | null {
  if (visits.length === 0) {
    return null
  }

  const sum = visits.reduce((total, visit) => total + visit.rating, 0)
  return Math.round((sum / visits.length) * 10) / 10
}

/** The most recently visited restaurants, newest first, one entry per restaurant. */
export function getRecentlyVisited(
  restaurants: Restaurant[],
  visits: Visit[],
  limit = 3,
): Restaurant[] {
  const latestVisitByRestaurant = new Map<string, Visit>()

  for (const visit of visits) {
    const current = latestVisitByRestaurant.get(visit.restaurantId)
    if (!current || compareVisitsNewestFirst(visit, current) < 0) {
      latestVisitByRestaurant.set(visit.restaurantId, visit)
    }
  }

  return [...latestVisitByRestaurant.entries()]
    .sort(([, a], [, b]) => compareVisitsNewestFirst(a, b))
    .map(([restaurantId]) => restaurants.find((restaurant) => restaurant.id === restaurantId))
    .filter((restaurant): restaurant is Restaurant => restaurant !== undefined)
    .slice(0, limit)
}
