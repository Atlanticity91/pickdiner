import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/db'
import { seedDevelopmentData } from '../src/db/seed'
import { getProgress } from '../src/db/selectors'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(async () => {
  await db.delete()
})

describe('seedDevelopmentData', () => {
  it('fills an empty database with sample restaurants and visits', async () => {
    await seedDevelopmentData()

    const restaurants = await db.restaurants.toArray()
    const visits = await db.visits.toArray()

    expect(restaurants.length).toBeGreaterThan(0)
    expect(restaurants.every((restaurant) => restaurant.name.startsWith('Sample'))).toBe(true)
    expect(visits.length).toBeGreaterThan(0)

    const progress = getProgress(restaurants, visits)
    expect(progress.done).toBeGreaterThan(0)
    expect(progress.done).toBeLessThan(progress.total)
  })

  it('does nothing when the database already has restaurants', async () => {
    await seedDevelopmentData()
    const restaurantCount = await db.restaurants.count()
    const visitCount = await db.visits.count()

    await seedDevelopmentData()

    expect(await db.restaurants.count()).toBe(restaurantCount)
    expect(await db.visits.count()).toBe(visitCount)
  })
})
