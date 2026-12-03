import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/db'
import {
  addRestaurant,
  addVisit,
  getRestaurant,
  listRestaurants,
  listVisitsForRestaurant,
  updateRestaurant,
} from '../src/db/queries'
import { isDone } from '../src/db/selectors'

const restaurantInput = {
  name: 'Sample Bistro',
  arrondissement: 6,
  cuisines: ['Bistro'],
  priceLevel: 2 as const,
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(async () => {
  await db.delete()
})

describe('addRestaurant', () => {
  it('stores a restaurant with a generated id and timestamps', async () => {
    const restaurant = await addRestaurant(restaurantInput)

    expect(restaurant.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    expect(restaurant.createdAt).toBeGreaterThan(0)
    expect(restaurant.updatedAt).toBe(restaurant.createdAt)
    await expect(getRestaurant(restaurant.id)).resolves.toEqual(restaurant)
  })
})

describe('listRestaurants', () => {
  it('returns restaurants sorted by name', async () => {
    await addRestaurant({ ...restaurantInput, name: 'Sample Zeta' })
    await addRestaurant({ ...restaurantInput, name: 'Sample Alpha' })

    const restaurants = await listRestaurants()

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      'Sample Alpha',
      'Sample Zeta',
    ])
  })
})

describe('updateRestaurant', () => {
  it('updates the fields and bumps updatedAt', async () => {
    const restaurant = await addRestaurant(restaurantInput)
    const updated = await updateRestaurant(restaurant.id, {
      name: 'Sample Bistro Renamed',
      priceLevel: 3,
    })

    expect(updated.name).toBe('Sample Bistro Renamed')
    expect(updated.priceLevel).toBe(3)
    expect(updated.createdAt).toBe(restaurant.createdAt)
    expect(updated.updatedAt).toBeGreaterThanOrEqual(restaurant.updatedAt)
  })

  it('throws when the restaurant does not exist', async () => {
    await expect(updateRestaurant('missing', { name: 'Nope' })).rejects.toThrow('not found')
  })
})

describe('addVisit', () => {
  it('stores the visit and makes the restaurant done', async () => {
    const restaurant = await addRestaurant(restaurantInput)

    const visit = await addVisit({
      restaurantId: restaurant.id,
      date: '2026-11-01',
      rating: 5,
      note: 'Sample note',
      tags: ['Would go again'],
    })

    expect(visit.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)

    const visits = await db.visits.toArray()
    expect(visits).toEqual([visit])
    expect(isDone(restaurant.id, visits)).toBe(true)
  })

  it('returns the visits for one restaurant, newest first', async () => {
    const restaurant = await addRestaurant(restaurantInput)

    await addVisit({ restaurantId: restaurant.id, date: '2026-01-01', rating: 3, tags: [] })
    await addVisit({ restaurantId: restaurant.id, date: '2026-06-01', rating: 5, tags: [] })

    const visits = await listVisitsForRestaurant(restaurant.id)

    expect(visits.map((visit) => visit.date)).toEqual(['2026-06-01', '2026-01-01'])
  })

  it('refuses a visit for an unknown restaurant', async () => {
    await expect(
      addVisit({ restaurantId: 'missing', date: '2026-11-01', rating: 4, tags: [] }),
    ).rejects.toThrow('not found')
  })
})
