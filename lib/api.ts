import { demoReceipt, demoSummaries } from './demo'
import { isScreenshotDemo } from './preview'
import type { Receipt, ReceiptDraft, ReceiptSummary } from './types'

async function parseError(response: Response) {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error || response.statusText
  } catch {
    return response.statusText
  }
}

export function imageUrl(key: string) {
  if (isScreenshotDemo()) {
    return key.includes('coffee') ? '/screenshots/receipt-coffee.png' : '/screenshots/receipt-market.png'
  }
  return `/api/images/${key}`
}

export async function listReceipts(): Promise<ReceiptSummary[]> {
  if (isScreenshotDemo()) return demoSummaries()
  const response = await fetch('/api/receipts')
  if (!response.ok) throw new Error(await parseError(response))
  const body = (await response.json()) as { receipts: ReceiptSummary[] }
  return body.receipts
}

export async function getReceipt(id: string): Promise<Receipt> {
  if (isScreenshotDemo()) {
    const receipt = demoReceipt(id)
    if (!receipt) throw new Error('Receipt not found')
    return receipt
  }
  const response = await fetch(`/api/receipts/${id}`)
  if (!response.ok) throw new Error(await parseError(response))
  return (await response.json()) as Receipt
}

function appendDraft(form: FormData, draft: ReceiptDraft) {
  form.set('title', draft.title)
  form.set('merchant', draft.merchant)
  form.set('amount', draft.amount)
  form.set('currency', draft.currency)
  form.set('date', draft.date)
  form.set('notes', draft.notes)
}

export async function createReceipt(draft: ReceiptDraft, files: File[]) {
  const form = new FormData()
  appendDraft(form, draft)
  for (const file of files) form.append('images', file)
  const response = await fetch('/api/receipts', { method: 'POST', body: form })
  if (!response.ok) throw new Error(await parseError(response))
  return (await response.json()) as Receipt
}

export async function updateReceipt(
  id: string,
  draft: ReceiptDraft,
  files: File[],
  removeImageIds: string[],
) {
  const form = new FormData()
  appendDraft(form, draft)
  for (const file of files) form.append('images', file)
  if (removeImageIds.length) form.set('removeImageIds', removeImageIds.join(','))
  const response = await fetch(`/api/receipts/${id}`, { method: 'PATCH', body: form })
  if (!response.ok) throw new Error(await parseError(response))
  return (await response.json()) as Receipt
}

export async function deleteReceipt(id: string) {
  const response = await fetch(`/api/receipts/${id}`, { method: 'DELETE' })
  if (!response.ok) throw new Error(await parseError(response))
}

export function todayInput() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function formatMoney(amount: string, currency: string) {
  if (!amount) return ''
  const value = Number(amount)
  if (Number.isNaN(value)) return `${amount} ${currency}`
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
  } catch {
    return `${amount} ${currency}`
  }
}

export function formatDay(date: string) {
  const parsed = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
