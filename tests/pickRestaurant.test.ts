import { describe, expect, it } from 'vitest'
import { pickRestaurant } from '../src/features/pick/pickRestaurant'
import { makeRestaurant, makeVisit } from './fixtures'
import type { Visit } from '../src/types'

describe('pickRestaurant', () => {
  it('returns null when all restaurants are done', () => {
    const restaurants = [makeRestaurant(), makeRestaurant({ id: 'restaurant-2' })]
    const visits: Visit[] = [
      makeVisit(),
      makeVisit({ id: 'visit-2', restaurantId: 'restaurant-2' }),
    ]

    expect(pickRestaurant(restaurants, visits, { cuisines: [], district: null })).toBeNull()
  })

  it('returns a random not-done restaurant', () => {
    const restaurants = [makeRestaurant(), makeRestaurant({ id: 'restaurant-2' })]
    const visits: Visit[] = [makeVisit({ id: 'visit-2', restaurantId: 'restaurant-2' })]

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: [], district: null },
      {
        random: () => 0,
      },
    )

    expect(result?.id).toBe('restaurant-1')
  })

  it('applies the cuisine filter', () => {
    const restaurants = [
      makeRestaurant({ cuisines: ['Bistro'] }),
      makeRestaurant({ id: 'restaurant-2', cuisines: ['Japanese'] }),
    ]
    const visits: Visit[] = []

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: ['Japanese'], district: null },
      { random: () => 0 },
    )

    expect(result?.id).toBe('restaurant-2')
  })

  it('applies the district filter', () => {
    const restaurants = [
      makeRestaurant({ arrondissement: 6 }),
      makeRestaurant({ id: 'restaurant-2', arrondissement: 11 }),
    ]
    const visits: Visit[] = []

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: [], district: 11 },
      { random: () => 0 },
    )

    expect(result?.id).toBe('restaurant-2')
  })

  it('returns null when no candidate matches the filters', () => {
    const restaurants = [makeRestaurant({ arrondissement: 6 })]
    const visits: Visit[] = []

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: [], district: 11 },
      { random: () => 0 },
    )

    expect(result).toBeNull()
  })

  it('drops the excluded restaurant unless it is the only candidate', () => {
    const restaurants = [
      makeRestaurant({ id: 'restaurant-1' }),
      makeRestaurant({ id: 'restaurant-2' }),
    ]
    const visits: Visit[] = []

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: [], district: null },
      { random: () => 0, excludeId: 'restaurant-1' },
    )

    expect(result?.id).toBe('restaurant-2')
  })

  it('keeps the excluded restaurant when it is the only candidate', () => {
    const restaurants = [makeRestaurant({ id: 'restaurant-1' })]
    const visits: Visit[] = []

    const result = pickRestaurant(
      restaurants,
      visits,
      { cuisines: [], district: null },
      { random: () => 0, excludeId: 'restaurant-1' },
    )

    expect(result?.id).toBe('restaurant-1')
  })

  it('returns null when there are no restaurants', () => {
    expect(pickRestaurant([], [], { cuisines: [], district: null })).toBeNull()
  })
})
