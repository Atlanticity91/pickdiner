import { z } from 'zod'
import type { PriceLevel, Rating, Restaurant, Visit } from '../../types'
import { db } from '../../db/db'

export const EXPORT_VERSION = 1

// ---------------------------------------------------------------------------
// Zod validation schema for import files
// ---------------------------------------------------------------------------

const VisitSchema = z.object({
  id: z.string().uuid(),
  restaurantId: z.string().uuid(),
  date: z.string().refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: 'Visit date must be YYYY-MM-DD',
  }),
  rating: z.number().int().min(1).max(5),
  note: z.string().optional(),
  tags: z.array(z.string()),
  createdAt: z.number().positive(),
  updatedAt: z.number().positive(),
})

const RestaurantSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  arrondissement: z.number().int().min(1).max(20),
  cuisines: z.array(z.string()),
  priceLevel: z.number().int().min(1).max(3),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  description: z.string().optional(),
  photo: z.string().optional(), // base64 data URL
  createdAt: z.number().positive(),
  updatedAt: z.number().positive(),
})

const ExportSchema = z.object({
  version: z.literal(EXPORT_VERSION),
  exportedAt: z.string().datetime(),
  restaurants: z.array(RestaurantSchema),
  visits: z.array(VisitSchema),
})

type ValidatedExport = z.infer<typeof ExportSchema>

/**
 * Validates an import file against the Zod schema.
 * Returns { ok: true, data } on success or { ok: false, error } on failure.
 */
export function validateImportFile(raw: unknown):
  | {
      ok: true
      data: ValidatedExport
    }
  | { ok: false; error: string } {
  const result = ExportSchema.safeParse(raw)

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    return { ok: false, error: `Invalid export file: ${issues}` }
  }

  return { ok: true, data: result.data }
}

/**
 * Converts a Blob to a base64 data URL.
 */
async function blobToDataUrl(blob: Blob): Promise<string> {
  const arrayBuffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  let binary = ''

  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }

  return `data:${blob.type};base64,${btoa(binary)}`
}

/**
 * A restaurant as stored in the export file: photo is a base64 data URL.
 */
type ExportedRestaurant = Omit<Restaurant, 'photo'> & {
  photo?: string
}

/**
 * Exports all restaurants and visits to a serializable object.
 * Photos are converted to base64 data URLs.
 */
export async function exportData(): Promise<{
  version: number
  exportedAt: string
  restaurants: ExportedRestaurant[]
  visits: Visit[]
}> {
  const [restaurants, visits] = await Promise.all([db.restaurants.toArray(), db.visits.toArray()])

  const restaurantsWithPhotos = await Promise.all(
    restaurants.map(async (restaurant: Restaurant) => {
      const photo = restaurant.photo ? await blobToDataUrl(restaurant.photo) : undefined

      return {
        ...restaurant,
        photo,
      } as ExportedRestaurant
    }),
  )

  return {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    restaurants: restaurantsWithPhotos,
    visits,
  }
}

/**
 * Imports restaurants and visits from a validated export object.
 * When replace is true, all existing data is cleared first.
 * When replace is false, data is merged (skipping duplicates by id).
 */
export async function importData(data: ValidatedExport, replace: boolean): Promise<void> {
  if (replace) {
    await db.restaurants.clear()
    await db.visits.clear()
  }

  const existingIds = new Set((await db.restaurants.toArray()).map((r: Restaurant) => r.id))

  for (const restaurant of data.restaurants) {
    if (existingIds.has(restaurant.id)) {
      continue
    }

    let photoBlob: Blob | undefined
    if (restaurant.photo) {
      photoBlob = await dataUrlToBlob(restaurant.photo)
    }

    await db.restaurants.add({
      ...restaurant,
      photo: photoBlob,
      priceLevel: restaurant.priceLevel as PriceLevel,
    } as Restaurant)
  }

  const existingVisitIds = new Set((await db.visits.toArray()).map((v: Visit) => v.id))

  for (const visit of data.visits) {
    if (existingVisitIds.has(visit.id)) {
      continue
    }

    await db.visits.add({
      ...visit,
      rating: visit.rating as Rating,
    } as Visit)
  }
}

/**
 * Converts a base64 data URL back to a Blob.
 */
async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const commaIndex = dataUrl.indexOf(',')
  if (commaIndex === -1) {
    throw new Error('Invalid data URL')
  }

  const base64 = dataUrl.slice(commaIndex + 1)
  const mimeType = dataUrl.slice(5, commaIndex) // between "data:" and ";"
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))

  return new Blob([bytes], { type: mimeType })
}
