import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public')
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

function png(size, paint) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1)
    raw[row] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = paint(x, y, size)
      const i = row + 1 + x * 4
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function paint(x, y, size) {
  const nx = x / size
  const ny = y / size
  const bg = [13, 18, 17, 255]
  const paper = [247, 241, 228, 255]
  const ink = [28, 42, 38, 255]
  const accent = [224, 122, 82, 255]
  const rx = 0.22
  const dx = Math.max(rx - nx, nx - (1 - rx), 0)
  const dy = Math.max(rx - ny, ny - (1 - rx), 0)
  if (dx * dx + dy * dy > rx * rx && (nx < rx || nx > 1 - rx) && (ny < rx || ny > 1 - rx)) {
    return [0, 0, 0, 0]
  }
  if (nx < 0.18 || nx > 0.82 || ny < 0.12 || ny > 0.88) return bg
  const zig = Math.abs(((nx * 18) % 1) - 0.5) < 0.12
  if (ny > 0.84 && zig) return bg
  if (ny > 0.22 && ny < 0.28 && nx > 0.28 && nx < 0.72) return accent
  if (ny > 0.38 && ny < 0.42 && nx > 0.28 && nx < 0.7) return ink
  if (ny > 0.48 && ny < 0.52 && nx > 0.28 && nx < 0.64) return ink
  if (ny > 0.58 && ny < 0.62 && nx > 0.28 && nx < 0.68) return ink
  if (ny > 0.7 && ny < 0.76 && nx > 0.28 && nx < 0.5) return accent
  return paper
}

for (const size of [32, 180, 192, 512]) {
  writeFileSync(join(outDir, size === 32 ? 'favicon-32.png' : `icon-${size}.png`), png(size, paint))
}
