import type { NewRestaurant, NewVisit, Restaurant, Visit } from '../types'
import { db } from './db'
import { compareVisitsNewestFirst } from './selectors'

let persistenceRequested = false

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  // Fallback for browsers without crypto.randomUUID (older Safari).
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}

/**
 * Ask the browser to keep our data. This is best effort: refusing must never
 * block a save.
 */
async function requestPersistentStorage(): Promise<void> {
  if (persistenceRequested) {
    return
  }
  persistenceRequested = true

  try {
    await navigator.storage?.persist?.()
  } catch {
    // Storage persistence is optional.
  }
}

export async function listRestaurants(): Promise<Restaurant[]> {
  const restaurants = await db.restaurants.toArray()
  return restaurants.sort((a, b) => a.name.localeCompare(b.name))
}

export function getRestaurant(id: string): Promise<Restaurant | undefined> {
  return db.restaurants.get(id)
}

export async function addRestaurant(input: NewRestaurant): Promise<Restaurant> {
  const now = Date.now()
  const restaurant: Restaurant = {
    ...input,
    id: createId(),
    createdAt: now,
    updatedAt: now,
  }

  await db.restaurants.add(restaurant)
  await requestPersistentStorage()

  return restaurant
}

export async function updateRestaurant(
  id: string,
  changes: Partial<NewRestaurant>,
): Promise<Restaurant> {
  const updated = await db.restaurants.update(id, { ...changes, updatedAt: Date.now() })

  if (updated === 0) {
    throw new Error(`Restaurant ${id} not found`)
  }

  const restaurant = await db.restaurants.get(id)

  if (!restaurant) {
    throw new Error(`Restaurant ${id} not found`)
  }

  return restaurant
}

export function listVisits(): Promise<Visit[]> {
  return db.visits.toArray()
}

export async function listVisitsForRestaurant(restaurantId: string): Promise<Visit[]> {
  const visits = await db.visits.where('restaurantId').equals(restaurantId).toArray()
  return visits.sort(compareVisitsNewestFirst)
}

export async function addVisit(input: NewVisit): Promise<Visit> {
  const restaurant = await db.restaurants.get(input.restaurantId)

  if (!restaurant) {
    throw new Error(`Restaurant ${input.restaurantId} not found`)
  }

  const now = Date.now()
  const visit: Visit = {
    ...input,
    id: createId(),
    createdAt: now,
    updatedAt: now,
  }

  await db.visits.add(visit)
  await requestPersistentStorage()

  return visit
}
