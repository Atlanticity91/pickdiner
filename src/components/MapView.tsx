import type { ErrorEvent, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Protocol } from 'pmtiles'
import * as maplibregl from 'maplibre-gl'
import { LIGHT, layers } from '@protomaps/basemaps'
import { db } from '../db/db'
import { formatArrondissement, formatPrice } from '../utils/format'
import styles from './MapView.module.css'

maplibregl.addProtocol('pmtiles', new Protocol().tile)
maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs')

const MAP_URL =
  import.meta.env.VITE_MAP_URL ?? `${import.meta.env.BASE_URL ?? '/'}map/paris.pmtiles`

const GLYPHS_URL = `${import.meta.env.BASE_URL ?? '/'}map/glyphs/{fontstack}/{range}.pbf`
const SPRITE_URL = `${import.meta.env.BASE_URL ?? '/'}map/sprite`

const BASE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    paris: {
      type: 'vector',
      url: `pmtiles://${MAP_URL}`,
    },
  },
  glyphs: GLYPHS_URL,
  sprite: SPRITE_URL,
  layers: layers('paris', LIGHT) as StyleSpecification['layers'],
}

type PinStatus = 'done' | 'todo'

function createPinElement(status: PinStatus): HTMLDivElement {
  const el = document.createElement('div')
  el.className = `pin pin-${status}`
  el.style.cursor = 'pointer'
  el.style.zIndex = '50'
  return el
}

type MapViewProps = {
  /** Current filter: 'all' | 'done' | 'todo' (map screen mode) */
  filter?: string
  /** Restaurant ID to centre and select on open (map screen mode) */
  focusId?: string | null
  /** Fired when a restaurant marker is tapped, or null when deselected (map screen mode) */
  onRestaurantSelect?: (restaurantId: string | null) => void
  /** Initial longitude (picker mode) */
  longitude?: number
  /** Initial latitude (picker mode) */
  latitude?: number
  /** Initial zoom (picker mode) */
  zoom?: number
  /** Fired when the user taps the map to place a pin (picker mode) */
  onLocationPick?: (lngLat: { lng: number; lat: number }) => void
  /** Selected location pin for picker mode */
  selectedLocation?: { lng: number; lat: number }
}

export function MapView({
  filter = 'all',
  focusId = null,
  onRestaurantSelect,
  longitude = 2.3522,
  latitude = 48.8566,
  zoom = 12,
  onLocationPick,
  selectedLocation,
}: MapViewProps) {
  const mapRef = useRef<MapLibreMap | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const markerRefs = useRef<Map<string, maplibregl.Marker>>(new Map())
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const selectedRestaurant = restaurants?.find((r) => r.id === selectedId) ?? null

  // --- Add markers ------------------------------------------------------------
  const addMarkers = useCallback(
    (map: MapLibreMap) => {
      if (!restaurants || !visits) {
        return
      }

      const doneIds = new Set(visits.map((v) => v.restaurantId))

      // Remove old markers
      const markers = markerRefs.current
      markers.forEach((m) => m.remove())
      markers.clear()

      let focusMarker: maplibregl.Marker | null = null

      for (const restaurant of restaurants) {
        if (restaurant.latitude == null || restaurant.longitude == null) {
          continue
        }

        // Apply filter
        const isDone = doneIds.has(restaurant.id)
        if (filter === 'done' && !isDone) continue
        if (filter === 'todo' && isDone) continue

        const status: PinStatus = isDone ? 'done' : 'todo'
        const el = createPinElement(status)

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([restaurant.longitude, restaurant.latitude])
          .addTo(map)

        markerRefs.current.set(restaurant.id, marker)

        el.addEventListener('click', (event: MouseEvent) => {
          event.stopPropagation()
          setSelectedId(restaurant.id)
          onRestaurantSelect?.(restaurant.id)
        })

        if (focusId === restaurant.id) {
          focusMarker = marker
        }
      }

      // Show the selected location pin in picker mode
      if (onLocationPick && selectedLocation) {
        const pinEl = createPinElement('todo')
        const pinMarker = new maplibregl.Marker({ element: pinEl, anchor: 'bottom' })
          .setLngLat([selectedLocation.lng, selectedLocation.lat])
          .addTo(map)
        markerRefs.current.set('selected-location', pinMarker)
      } else {
        markerRefs.current.get('selected-location')?.remove()
        markerRefs.current.delete('selected-location')
      }

      // Focus on the requested restaurant
      if (focusId && focusMarker) {
        const restaurant = restaurants.find((r) => r.id === focusId)
        if (restaurant) {
          map.easeTo({
            center: [restaurant.longitude!, restaurant.latitude!],
            zoom: 15,
            duration: 1000,
          })
          queueMicrotask(() => setSelectedId(focusId))
        }
      } else if (focusId && !focusMarker) {
        setLoadError("This restaurant doesn't have a location on the map.")
      }
    },
    [restaurants, visits, filter, focusId, onRestaurantSelect, selectedLocation, onLocationPick],
  )

  // --- Map initialisation -------------------------------------------------
  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASE_STYLE,
      center: [longitude, latitude],
      zoom,
      minZoom: 10,
      maxZoom: 17,
      attributionControl: false,
      interactive: true,
    })

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: '© OpenStreetMap contributors · Protomaps',
      }),
    )

    map.on('load', () => {
      setLoadError(null)
      addMarkers(map)
    })

    map.on('error', (event: ErrorEvent) => {
      setLoadError(event.error?.message ?? 'The map failed to load')
    })

    // Handle map clicks: picker mode places a pin, map screen mode deselects
    map.on('click', (event: maplibregl.MapMouseEvent) => {
      if (onLocationPick) {
        onLocationPick({ lng: event.lngLat.lng, lat: event.lngLat.lat })
        return
      }
      setSelectedId(null)
      onRestaurantSelect?.(null)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [latitude, longitude, onLocationPick, onRestaurantSelect, zoom, addMarkers])

  // Re-render markers when data changes
  useEffect(() => {
    const map = mapRef.current
    if (!map || !restaurants || !visits) {
      return
    }
    addMarkers(map)
  }, [addMarkers, restaurants, visits])

  return (
    <div className={[styles.map, loadError ? styles.mapError : ''].filter(Boolean).join(' ')}>
      <div ref={containerRef} className={styles.container} />
      {loadError && (
        <div className={styles.error}>
          {loadError}
          <button
            type="button"
            className={styles.errorRetry}
            onClick={() => {
              setLoadError(null)
              window.location.reload()
            }}
          >
            Refresh
          </button>
        </div>
      )}
      {selectedRestaurant && (
        <div className={styles.bottomCard}>
          <button
            type="button"
            className={styles.closeCard}
            onClick={() => setSelectedId(null)}
            aria-label="Close"
          >
            ✕
          </button>
          <div className={styles.cardContent}>
            {selectedRestaurant.photo ? (
              <img
                className={styles.cardPhoto}
                src={URL.createObjectURL(selectedRestaurant.photo)}
                alt=""
              />
            ) : (
              <div className={styles.cardPhotoFallback}>
                <span style={{ fontSize: 24 }}>🍽️</span>
              </div>
            )}
            <div className={styles.cardInfo}>
              <div className={styles.cardSubtitle}>
                {selectedRestaurant.address ? (
                  <>
                    Paris {formatArrondissement(selectedRestaurant.arrondissement)} ·{' '}
                    {selectedRestaurant.address}
                  </>
                ) : (
                  <>Paris {formatArrondissement(selectedRestaurant.arrondissement)}</>
                )}
              </div>
              <h3 className={styles.cardName}>{selectedRestaurant.name}</h3>
              <div className={styles.cardChips}>
                {selectedRestaurant.cuisines.map((c: string) => (
                  <span key={c} className={styles.cardChip}>
                    {c}
                  </span>
                ))}
                <span className={styles.cardChip}>
                  {formatPrice(selectedRestaurant.priceLevel)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.cardDetails}
            onClick={() => {
              onRestaurantSelect?.(selectedRestaurant.id)
            }}
          >
            Details
          </button>
        </div>
      )}
    </div>
  )
}
