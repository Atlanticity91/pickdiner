import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

copyFileSync(
  resolve('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'),
  resolve('public/maplibre-gl-worker.mjs'),
)

console.log('Copied MapLibre GL worker to public/')
