/**
 * Generates the PWA PNG icons with no third-party dependencies.
 *
 * The artwork is drawn at 4x resolution and box-filtered down, which gives
 * clean antialiased edges without needing an image library.
 *
 * Run with: npm run icons
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { deflateSync } from 'node:zlib'

const SUPERSAMPLE = 4
const UNITS = 100
const PINK = [0xd6, 0x33, 0x6c]
const WHITE = [0xff, 0xff, 0xff]

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let crc = 0xffffffff
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function encodePng(size, pixels) {
  const stride = size * 4 + 1
  const raw = Buffer.alloc(stride * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0
    for (let i = 0; i < size * 4; i += 1) {
      raw[y * stride + 1 + i] = pixels[y * size * 4 + i]
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // colour type: RGBA
  header[10] = 0
  header[11] = 0
  header[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function createCanvas(size) {
  const px = size * SUPERSAMPLE
  return { px, data: new Uint8Array(px * px * 4) }
}

function paintPixel(canvas, x, y, colour) {
  const index = (y * canvas.px + x) * 4
  canvas.data[index] = colour[0]
  canvas.data[index + 1] = colour[1]
  canvas.data[index + 2] = colour[2]
  canvas.data[index + 3] = 255
}

function fillRoundedRect(canvas, x, y, w, h, r, colour = WHITE) {
  const radius = Math.min(r, w / 2, h / 2)
  const scale = canvas.px / UNITS
  const x0 = Math.max(0, Math.floor(x * scale))
  const y0 = Math.max(0, Math.floor(y * scale))
  const x1 = Math.min(canvas.px - 1, Math.ceil((x + w) * scale))
  const y1 = Math.min(canvas.px - 1, Math.ceil((y + h) * scale))

  for (let py = y0; py <= y1; py += 1) {
    for (let px = x0; px <= x1; px += 1) {
      const ux = (px + 0.5) / scale
      const uy = (py + 0.5) / scale
      if (ux < x || ux > x + w || uy < y || uy > y + h) continue
      if (radius <= 0) {
        paintPixel(canvas, px, py, colour)
        continue
      }
      const cx = Math.min(Math.max(ux, x + radius), x + w - radius)
      const cy = Math.min(Math.max(uy, y + radius), y + h - radius)
      if ((ux - cx) ** 2 + (uy - cy) ** 2 <= radius ** 2) {
        paintPixel(canvas, px, py, colour)
      }
    }
  }
}

function fillPolygon(canvas, points, colour = WHITE) {
  const scale = canvas.px / UNITS
  const ys = points.map((point) => point[1])
  const minY = Math.max(0, Math.floor(Math.min(...ys) * scale))
  const maxY = Math.min(canvas.px - 1, Math.ceil(Math.max(...ys) * scale))

  for (let py = minY; py <= maxY; py += 1) {
    const uy = (py + 0.5) / scale
    const crossings = []

    for (let i = 0; i < points.length; i += 1) {
      const [ax, ay] = points[i]
      const [bx, by] = points[(i + 1) % points.length]
      if (ay === by) continue
      if (uy >= Math.min(ay, by) && uy < Math.max(ay, by)) {
        crossings.push(ax + ((uy - ay) / (by - ay)) * (bx - ax))
      }
    }

    crossings.sort((a, b) => a - b)

    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const startX = Math.max(0, Math.ceil(crossings[i] * scale - 0.5))
      const endX = Math.min(canvas.px - 1, Math.floor(crossings[i + 1] * scale - 0.5))
      for (let px = startX; px <= endX; px += 1) {
        paintPixel(canvas, px, py, colour)
      }
    }
  }
}

function drawMark(canvas, scale) {
  const tx = (value) => 50 + (value - 50) * scale
  const ty = (value) => 50 + (value - 50) * scale
  const rect = (x, y, w, h, r) =>
    fillRoundedRect(canvas, tx(x), ty(y), w * scale, h * scale, r * scale)

  // Fork: three tines, a head and a handle.
  rect(34, 20, 3.4, 26, 1.7)
  rect(40.6, 20, 3.4, 26, 1.7)
  rect(47.2, 20, 3.4, 26, 1.7)
  rect(33.5, 42, 17.5, 8, 3)
  rect(38.3, 49, 7, 33, 3.5)

  // Knife: slanted blade and a handle.
  fillPolygon(
    canvas,
    [
      [58.5, 20],
      [65.5, 27],
      [65.5, 47],
      [58.5, 47],
    ].map(([x, y]) => [tx(x), ty(y)]),
  )
  rect(58.5, 47, 7, 35, 3.5)
}

function downsample(canvas, size) {
  const output = new Uint8Array(size * size * 4)
  const factor = canvas.px / size

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0
      let green = 0
      let blue = 0
      let alpha = 0

      for (let sy = 0; sy < factor; sy += 1) {
        for (let sx = 0; sx < factor; sx += 1) {
          const index = ((y * factor + sy) * canvas.px + (x * factor + sx)) * 4
          const coverage = canvas.data[index + 3] / 255
          red += canvas.data[index] * coverage
          green += canvas.data[index + 1] * coverage
          blue += canvas.data[index + 2] * coverage
          alpha += coverage
        }
      }

      const out = (y * size + x) * 4
      if (alpha > 0) {
        output[out] = Math.round(red / alpha)
        output[out + 1] = Math.round(green / alpha)
        output[out + 2] = Math.round(blue / alpha)
      }
      output[out + 3] = Math.round((alpha / (factor * factor)) * 255)
    }
  }

  return output
}

function renderIcon(size, { rounded, markScale }) {
  const canvas = createCanvas(size)
  fillRoundedRect(canvas, 0, 0, UNITS, UNITS, rounded ? 22 : 0, PINK)
  drawMark(canvas, markScale)
  return encodePng(size, downsample(canvas, size))
}

const targets = [
  { file: 'public/icons/icon-192.png', size: 192, rounded: true, markScale: 1 },
  { file: 'public/icons/icon-512.png', size: 512, rounded: true, markScale: 1 },
  { file: 'public/icons/icon-maskable-512.png', size: 512, rounded: false, markScale: 0.72 },
  { file: 'public/apple-touch-icon.png', size: 180, rounded: false, markScale: 1 },
]

for (const target of targets) {
  mkdirSync(dirname(target.file), { recursive: true })
  writeFileSync(target.file, renderIcon(target.size, target))
  console.log(`wrote ${target.file}`)
}
