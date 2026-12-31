import type { Receipt, ReceiptSummary } from './types'

const coffee: Receipt = {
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
}

const market: Receipt = {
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
}

export const demoReceipts = [coffee, market]

export function demoSummaries(): ReceiptSummary[] {
  return demoReceipts.map((receipt) => ({
    id: receipt.id,
    title: receipt.title,
    merchant: receipt.merchant,
    amount: receipt.amount,
    currency: receipt.currency,
    date: receipt.date,
    updatedAt: receipt.updatedAt,
    thumbKey: receipt.images[0]?.key ?? null,
    imageCount: receipt.images.length,
  }))
}

export function demoReceipt(id: string) {
  return demoReceipts.find((receipt) => receipt.id === id) ?? null
}
