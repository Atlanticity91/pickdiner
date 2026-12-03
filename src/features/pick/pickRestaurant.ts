import type { Restaurant, Visit } from '../../types'

export type PickFilters = {
  cuisines: string[]
  district: number | null
}

export type PickOptions = {
  excludeId?: string
  random?: () => number
}

/**
 * Picks a random restaurant from the ones not yet done, applying the given
 * cuisine and district filters.
 *
 * - Candidates are restaurants with at least one visit? No: candidates are
 *   restaurants that are NOT done (no visits).
 * - Cuisine filter: restaurant must have at least one of the selected cuisines.
 *   Empty cuisine list means "any type".
 * - District filter: restaurant must be in the selected district.
 *   Null district means "any district".
 * - If excludeId is set, drop that restaurant unless it is the only candidate.
 * - Accepts an optional `random` function (defaults to Math.random) so tests
 *   can be deterministic.
 */
export function pickRestaurant(
  restaurants: Restaurant[],
  visits: Visit[],
  filters: PickFilters,
  options: PickOptions = {},
): Restaurant | null {
  const { random = Math.random } = options

  const doneIds = new Set(visits.map((visit) => visit.restaurantId))

  let candidates = restaurants.filter((restaurant) => !doneIds.has(restaurant.id))

  // Cuisine filter: any of the selected cuisines. Empty = any.
  if (filters.cuisines.length > 0) {
    candidates = candidates.filter((restaurant) =>
      restaurant.cuisines.some((cuisine) => filters.cuisines.includes(cuisine)),
    )
  }

  // District filter. Null = any district.
  if (filters.district !== null) {
    candidates = candidates.filter((restaurant) => restaurant.arrondissement === filters.district)
  }

  // Exclude ID, unless it is the only candidate left.
  if (options.excludeId && candidates.length > 1) {
    candidates = candidates.filter((restaurant) => restaurant.id !== options.excludeId)
  }

  if (candidates.length === 0) {
    return null
  }

  const index = Math.floor(random() * candidates.length)
  return candidates[index]
}
