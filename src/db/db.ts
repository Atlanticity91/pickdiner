import Dexie, { type Table } from 'dexie'
import type { Restaurant, Visit } from '../types'

export const DB_NAME = 'pickdiner'

/**
 * Local-first storage. A restaurant is "done" when it has at least one visit;
 * there is no separate done flag.
 */
export const db = new Dexie(DB_NAME) as Dexie & {
  restaurants: Table<Restaurant, string>
  visits: Table<Visit, string>
}

db.version(1).stores({
  restaurants: 'id, arrondissement',
  visits: 'id, restaurantId, date',
})
