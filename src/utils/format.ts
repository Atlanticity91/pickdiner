import type { PriceLevel } from '../types'

/** 1 -> "1er", 2 -> "2e", ... 20 -> "20e" */
export function formatArrondissement(arrondissement: number): string {
  return arrondissement === 1 ? '1er' : `${arrondissement}e`
}

export function formatPrice(priceLevel: PriceLevel): string {
  return '€'.repeat(priceLevel)
}

export function formatAverageRating(rating: number): string {
  return rating.toFixed(1)
}
