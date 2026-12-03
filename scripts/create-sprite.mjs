import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Minimal 1x1 transparent PNG (base64 decoded)
const transparentPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

mkdirSync(join('public', 'map'), { recursive: true })
writeFileSync(join('public', 'map', 'sprite.json'), '{}')
writeFileSync(join('public', 'map', 'sprite.png'), transparentPng)

console.log('Created minimal sprite.json and sprite.png')
