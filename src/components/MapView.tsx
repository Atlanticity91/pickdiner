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
  el.style.position = 'absolute'
  el.style.width = '32px'
  el.style.height = '32px'
  el.style.borderRadius = '50% 50% 50% 0'
  el.style.transform = 'rotate(-45deg)'
  el.style.cursor = 'pointer'
  el.style.zIndex = '50'
  el.style.background = status === 'done' ? '#e8577d' : '#9a9097'
  return el
}

type MapViewProps = {
  filter?: string
  focusId?: string | null
  onRestaurantSelect?: (restaurantId: string | null) => void
  longitude?: number
  latitude?: number
  zoom?: number
  onLocationPick?: (lngLat: { lng: number; lat: number }) => void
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
  const markerRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const restaurants = useLiveQuery(() => db.restaurants.toArray())
  const visits = useLiveQuery(() => db.visits.toArray())

  const selectedRestaurant = restaurants?.find((r) => r.id === selectedId) ?? null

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
    })

    map.on('error', (event: ErrorEvent) => {
      if (event.error?.message?.includes('Tile')) {
        return
      }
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
  }, [latitude, longitude, onLocationPick, onRestaurantSelect, zoom])

  // --- Add/update markers -------------------------------------------------
  const updateMarkers = useCallback((map: MapLibreMap) => {
    if (!restaurants || !visits || !containerRef.current) {
      return
    }

    const doneIds = new Set(visits.map((v) => v.restaurantId))

    // Remove old markers
    markerRefs.current.forEach((el) => el.remove())
    markerRefs.current.clear()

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

      // Position marker using map.project()
      const point = map.project([restaurant.longitude, restaurant.latitude])
      el.style.left = (point.x - 16) + 'px'
      el.style.top = (point.y - 32) + 'px'

      containerRef.current.appendChild(el)
      markerRefs.current.set(restaurant.id, el)

      el.addEventListener('click', (event: MouseEvent) => {
        event.stopPropagation()
        setSelectedId(restaurant.id)
        onRestaurantSelect?.(restaurant.id)
      })
    }

    // Show the selected location pin in picker mode
    if (onLocationPick && selectedLocation) {
      const pinEl = createPinElement('todo')
      const point = map.project([selectedLocation.lng, selectedLocation.lat])
      pinEl.style.left = (point.x - 16) + 'px'
      pinEl.style.top = (point.y - 32) + 'px'
      containerRef.current.appendChild(pinEl)
      markerRefs.current.set('selected-location', pinEl)
    }

    // Focus on the requested restaurant
    if (focusId && focusId !== selectedId) {
      const restaurant = restaurants.find((r) => r.id === focusId)
      if (restaurant && restaurant.latitude != null && restaurant.longitude != null) {
        map.easeTo({
          center: [restaurant.longitude, restaurant.latitude],
          zoom: 15,
          duration: 1000,
        })
      }
    }
  }, [restaurants, visits, filter, focusId, onRestaurantSelect, selectedLocation, onLocationPick])

  // --- Map initialisation -------------------------------------------------
  useEffect(() => {
    const map = mapRef.current
    if (!map || !restaurants || !visits || !containerRef.current) {
      return
    }
    updateMarkers(map)
  }, [updateMarkers, restaurants, visits])

  // Reposition markers when map moves/zooms
  useEffect(() => {
    const map = mapRef.current
    if (!map || !restaurants || !visits || !containerRef.current) {
      return
    }
    map.on('move', () => {
      const containerEl = containerRef.current
      if (!containerEl) return
      const containerRect = containerEl.getBoundingClientRect()
      const mapRect = map.getContainer().getBoundingClientRect()
      const offsetX = containerRect.left - mapRect.left
      const offsetY = containerRect.top - mapRect.top

      markerRefs.current.forEach((el, id) => {
        if (id === 'selected-location') return
        const restaurant = restaurants.find((r) => r.id === id)
        if (!restaurant || restaurant.latitude == null || restaurant.longitude == null) {
          return
        }
        const point = map.project([restaurant.longitude, restaurant.latitude])
        el.style.left = (point.x - 16 + offsetX) + 'px'
        el.style.top = (point.y - 32 + offsetY) + 'px'
      })

      if (onLocationPick && selectedLocation) {
        const pinEl = document.getElementById('pin-selected-location')
        if (pinEl) {
          const point = map.project([selectedLocation.lng, selectedLocation.lat])
          pinEl.style.left = (point.x - 16 + offsetX) + 'px'
          pinEl.style.top = (point.y - 32 + offsetY) + 'px'
        }
      }
    })
  }, [restaurants, visits, filter, selectedLocation, onLocationPick])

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
