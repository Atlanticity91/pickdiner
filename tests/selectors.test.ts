import { describe, expect, it } from 'vitest'
import {
  getAverageRating,
  getDoneRestaurants,
  getProgress,
  getRecentlyVisited,
  getVisitsForRestaurant,
  isDone,
} from '../src/db/selectors'
import { makeRestaurant, makeVisit } from './fixtures'
import type { Rating } from '../src/types'

describe('isDone', () => {
  it('is false when the restaurant has no visits', () => {
    expect(isDone('restaurant-1', [])).toBe(false)
  })

  it('ignores visits belonging to other restaurants', () => {
    const visits = [makeVisit({ restaurantId: 'restaurant-2' })]
    expect(isDone('restaurant-1', visits)).toBe(false)
  })

  it('is true as soon as the restaurant has one visit', () => {
    const visits = [makeVisit(), makeVisit({ id: 'visit-2' })]
    expect(isDone('restaurant-1', visits)).toBe(true)
  })
})

describe('getDoneRestaurants', () => {
  it('keeps only restaurants with visits and ignores orphan visits', () => {
    const first = makeRestaurant()
    const second = makeRestaurant({ id: 'restaurant-2', name: 'Sample Ramen Bar' })

    const done = getDoneRestaurants(
      [first, second],
      [makeVisit(), makeVisit({ id: 'visit-2', restaurantId: 'unknown' })],
    )

    expect(done).toEqual([first])
  })
})

describe('getProgress', () => {
  it('reports zero when there are no restaurants', () => {
    expect(getProgress([], [])).toEqual({ done: 0, total: 0, percentage: 0 })
  })

  it('rounds the percentage to the nearest whole number', () => {
    const restaurants = [
      makeRestaurant(),
      makeRestaurant({ id: 'restaurant-2' }),
      makeRestaurant({ id: 'restaurant-3' }),
    ]

    expect(getProgress(restaurants, [makeVisit()])).toEqual({
      done: 1,
      total: 3,
      percentage: 33,
    })

    expect(
      getProgress(restaurants, [
        makeVisit(),
        makeVisit({ id: 'visit-2', restaurantId: 'restaurant-2' }),
      ]),
    ).toEqual({
      done: 2,
      total: 3,
      percentage: 67,
    })
  })

  it('reaches 100% when every restaurant is done', () => {
    const restaurants = [makeRestaurant(), makeRestaurant({ id: 'restaurant-2' })]
    const visits = [makeVisit(), makeVisit({ id: 'visit-2', restaurantId: 'restaurant-2' })]

    expect(getProgress(restaurants, visits)).toEqual({ done: 2, total: 2, percentage: 100 })
  })
})

describe('getAverageRating', () => {
  it('is null without visits', () => {
    expect(getAverageRating([])).toBeNull()
  })

  it('returns the mean of the visit ratings with one decimal', () => {
    expect(getAverageRating([makeVisit({ rating: 4 })])).toBe(4)
    expect(
      getAverageRating([makeVisit({ rating: 4 }), makeVisit({ id: 'visit-2', rating: 5 })]),
    ).toBe(4.5)
    expect(
      getAverageRating([
        makeVisit({ rating: 4 }),
        makeVisit({ id: 'visit-2', rating: 4 }),
        makeVisit({ id: 'visit-3', rating: 5 }),
      ]),
    ).toBe(4.3)
  })

  it('handles the full rating range', () => {
    const ratings: Rating[] = [1, 2, 3, 4, 5]
    const visits = ratings.map((rating, index) => makeVisit({ id: `visit-${index}`, rating }))

    expect(getAverageRating(visits)).toBe(3)
  })
})

describe('getVisitsForRestaurant', () => {
  it('filters out other restaurants and sorts newest first', () => {
    const visits = [
      makeVisit({ id: 'old', date: '2026-01-01' }),
      makeVisit({ id: 'new', date: '2026-06-01' }),
      makeVisit({ id: 'other', restaurantId: 'restaurant-2', date: '2026-12-01' }),
    ]

    expect(getVisitsForRestaurant(visits, 'restaurant-1').map((visit) => visit.id)).toEqual([
      'new',
      'old',
    ])
  })

  it('uses the creation time to break ties on the same date', () => {
    const visits = [
      makeVisit({ id: 'first', date: '2026-06-01', createdAt: 1 }),
      makeVisit({ id: 'second', date: '2026-06-01', createdAt: 2 }),
    ]

    expect(getVisitsForRestaurant(visits, 'restaurant-1').map((visit) => visit.id)).toEqual([
      'second',
      'first',
    ])
  })
})

describe('getRecentlyVisited', () => {
  it('returns distinct restaurants ordered by their latest visit', () => {
    const first = makeRestaurant()
    const second = makeRestaurant({ id: 'restaurant-2', name: 'Sample Ramen Bar' })
    const third = makeRestaurant({ id: 'restaurant-3', name: 'Sample Bakery' })

    const recentlyVisited = getRecentlyVisited(
      [first, second, third],
      [
        makeVisit({ restaurantId: first.id, date: '2026-01-01' }),
        makeVisit({ id: 'visit-2', restaurantId: second.id, date: '2026-05-01' }),
        makeVisit({ id: 'visit-3', restaurantId: first.id, date: '2026-04-01' }),
      ],
    )

    expect(recentlyVisited.map((restaurant) => restaurant.id)).toEqual([
      'restaurant-2',
      'restaurant-1',
    ])
  })

  it('ignores visits for restaurants that no longer exist', () => {
    const restaurant = makeRestaurant()
    const visits = [makeVisit(), makeVisit({ id: 'visit-2', restaurantId: 'deleted' })]

    expect(getRecentlyVisited([restaurant], visits)).toEqual([restaurant])
  })

  it('respects the limit', () => {
    const restaurants = [
      makeRestaurant(),
      makeRestaurant({ id: 'restaurant-2' }),
      makeRestaurant({ id: 'restaurant-3' }),
      makeRestaurant({ id: 'restaurant-4' }),
    ]
    const visits = restaurants.map((restaurant, index) =>
      makeVisit({
        id: `visit-${index}`,
        restaurantId: restaurant.id,
        date: `2026-0${index + 1}-01`,
      }),
    )

    expect(getRecentlyVisited(restaurants, visits, 2).map((restaurant) => restaurant.id)).toEqual([
      'restaurant-4',
      'restaurant-3',
    ])
  })
})
