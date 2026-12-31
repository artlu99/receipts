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
      const [r, g, b, a] = paint(x, y, width, height)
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

function receiptPhoto(kind) {
  return png(720, 960, (x, y, width, height) => {
    const nx = x / width
    const ny = y / height
    const table = kind === 'coffee' ? [62, 42, 32, 255] : [54, 78, 48, 255]
    const paper = [247, 241, 228, 255]
    const ink = [36, 42, 40, 255]
    const accent = kind === 'coffee' ? [140, 72, 42, 255] : [46, 110, 72, 255]
    if (nx < 0.12 || nx > 0.88 || ny < 0.08 || ny > 0.92) return table
    const zig = Math.abs(((nx * 22) % 1) - 0.5) < 0.14
    if (ny > 0.88 && zig) return table
    if (ny > 0.14 && ny < 0.2 && nx > 0.22 && nx < 0.78) return accent
    if (ny > 0.28 && ny < 0.31 && nx > 0.22 && nx < 0.7) return ink
    if (ny > 0.36 && ny < 0.39 && nx > 0.22 && nx < 0.64) return ink
    if (ny > 0.44 && ny < 0.47 && nx > 0.22 && nx < 0.68) return ink
    if (ny > 0.58 && ny < 0.63 && nx > 0.22 && nx < 0.5) return accent
    if (ny > 0.72 && ny < 0.78 && nx > 0.22 && nx < 0.78) return ink
    return paper
  })
}

writeFileSync(join(outDir, 'receipt-coffee.png'), receiptPhoto('coffee'))
writeFileSync(join(outDir, 'receipt-market.png'), receiptPhoto('market'))
