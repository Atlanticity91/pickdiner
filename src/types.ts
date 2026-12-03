export type PriceLevel = 1 | 2 | 3

export type Rating = 1 | 2 | 3 | 4 | 5

export type Restaurant = {
  id: string
  name: string
  arrondissement: number
  cuisines: string[]
  priceLevel: PriceLevel
  address?: string
  latitude?: number
  longitude?: number
  description?: string
  photo?: Blob
  createdAt: number
  updatedAt: number
}

export type Visit = {
  id: string
  restaurantId: string
  date: string
  rating: Rating
  note?: string
  tags: string[]
  createdAt: number
  updatedAt: number
}

export type NewRestaurant = Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>

export type NewVisit = Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>
