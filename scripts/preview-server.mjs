import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(new URL('..', import.meta.url)))
const staticDir = join(root, 'dist/static')
const port = Number(process.env.PORT || 4173)

const receipts = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Market greens',
    merchant: 'Corner Market',
    amount: '18.40',
    currency: 'USD',
    date: '2026-12-30',
    notes: 'Salad and bread',
    createdAt: '2026-12-30T18:00:00.000Z',
    updatedAt: '2026-12-30T18:00:00.000Z',
    images: [
      {
        id: 'img-1',
        key: 'demo/market.png',
        contentType: 'image/png',
        filename: 'market.png',
        size: 1200,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Coffee',
    merchant: 'Blue Bottle',
    amount: '5.00',
    currency: 'USD',
    date: '2026-12-31',
    notes: 'Latte',
    createdAt: '2026-12-31T09:00:00.000Z',
    updatedAt: '2026-12-31T09:00:00.000Z',
    images: [
      {
        id: 'img-2',
        key: 'demo/coffee.png',
        contentType: 'image/png',
        filename: 'coffee.png',
        size: 1200,
      },
    ],
  },
]

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}

function send(res, status, body, type) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' })
  res.end(body)
}

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${port}`)
  if (url.pathname === '/api/receipts') {
    send(
      res,
      200,
      JSON.stringify({
        receipts: receipts.map((receipt) => ({
          id: receipt.id,
          title: receipt.title,
          merchant: receipt.merchant,
          amount: receipt.amount,
          currency: receipt.currency,
          date: receipt.date,
          updatedAt: receipt.updatedAt,
          thumbKey: receipt.images[0]?.key ?? null,
          imageCount: receipt.images.length,
        })),
      }),
      'application/json',
    )
    return
  }
  const receiptMatch = url.pathname.match(/^\/api\/receipts\/([^/]+)$/)
  if (receiptMatch) {
    const receipt = receipts.find((item) => item.id === receiptMatch[1])
    send(res, receipt ? 200 : 404, JSON.stringify(receipt || { error: 'not found' }), 'application/json')
    return
  }
  if (url.pathname.startsWith('/api/images/')) {
    const name = url.pathname.includes('coffee') ? 'receipt-coffee.png' : 'receipt-market.png'
    const png = readFileSync(join(root, 'public/screenshots', name))
    send(res, 200, png, 'image/png')
    return
  }

  let file = join(staticDir, url.pathname === '/' ? 'index.html' : url.pathname)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`
  if (!existsSync(file)) {
    if (extname(url.pathname)) {
      send(res, 404, 'not found', 'text/plain')
      return
    }
    file = join(staticDir, 'index.html')
  }
  send(res, 200, readFileSync(file), types[extname(file)] || 'application/octet-stream')
})

server.listen(port, '127.0.0.1', () => {
  console.log(`preview http://127.0.0.1:${port}`)
})
