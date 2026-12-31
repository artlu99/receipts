import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public/screenshots')
mkdirSync(outDir, { recursive: true })

function crc32(buf) {
  let crc = ~0
  for (const byte of buf) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return ~crc >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type)
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crc])
}

function png(width, height, paint) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = paint(x, y)
      const i = row + 1 + x * 4
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function screen(kind) {
  return png(780, 1688, (x, y) => {
    const bg = [18, 24, 22, 255]
    const card = [28, 36, 33, 255]
    const paper = [247, 241, 228, 255]
    const accent = [196, 92, 54, 255]
    if (y < 90) return [28, 42, 38, 255]
    if (kind === 'timeline') {
      if (y > 140 && y < 210 && x > 40 && x < 420) return paper
      const row = Math.floor((y - 250) / 180)
      if (row >= 0 && row < 6 && y % 180 > 20 && y % 180 < 160 && x > 36 && x < 744) {
        if (x < 180) return accent
        return card
      }
    }
    if (kind === 'new') {
      if (y > 150 && y < 230 && x > 40 && x < 360) return paper
      if (y > 280 && y < 980 && x > 40 && x < 740) return card
      if (y > 1040 && y < 1140 && x > 40 && x < 740) return accent
    }
    if (kind === 'detail') {
      if (y > 140 && y < 220 && x > 40 && x < 400) return paper
      if (y > 260 && y < 980 && x > 40 && x < 740) return paper
      if (y > 1040 && y < 1180 && x > 40 && x < 740) return card
    }
    return bg
  })
}

for (const kind of ['timeline', 'new', 'detail']) {
  writeFileSync(join(outDir, `${kind}.png`), screen(kind))
}
