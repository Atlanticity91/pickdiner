import type { Restaurant, Visit } from '../src/types'

export function makeRestaurant(overrides: Partial<Restaurant> = {}): Restaurant {
  return {
    id: 'restaurant-1',
    name: 'Sample Bistro',
    arrondissement: 6,
    cuisines: ['Bistro'],
    priceLevel: 2,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}

export function makeVisit(overrides: Partial<Visit> = {}): Visit {
  return {
    id: 'visit-1',
    restaurantId: 'restaurant-1',
    date: '2026-11-01',
    rating: 4,
    tags: [],
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  }
}
