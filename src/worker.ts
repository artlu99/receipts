type Env = {
  ASSETS: Fetcher
  RECEIPTS: R2Bucket
  META: KVNamespace
}

type ReceiptImage = {
  id: string
  key: string
  contentType: string
  filename: string
  size: number
}

type Receipt = {
  id: string
  title: string
  merchant: string
  amount: string
  currency: string
  date: string
  notes: string
  createdAt: string
  updatedAt: string
  images: ReceiptImage[]
}

type TimelineIndex = {
  ids: string[]
}

const INDEX_KEY = 'timeline:index'
const ITEM_PREFIX = 'receipt:'
const MAX_IMAGES = 12
const MAX_IMAGE_BYTES = 20 * 1024 * 1024
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/avif',
])

const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'cache-control': 'no-store' },
  })

const error = (message: string, status: number) => json({ error: message }, status)

const itemKey = (id: string) => `${ITEM_PREFIX}${id}`

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function asText(value: FormDataEntryValue | null, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function normalizeDraft(input: {
  title?: string
  merchant?: string
  amount?: string
  currency?: string
  date?: string
  notes?: string
}) {
  const title = (input.title ?? '').trim()
  const merchant = (input.merchant ?? '').trim()
  const amount = (input.amount ?? '').trim()
  const currency = ((input.currency ?? 'USD').trim() || 'USD').toUpperCase()
  const date = (input.date ?? '').trim() || today()
  const notes = (input.notes ?? '').trim()
  if (!title && !merchant) {
    throw new Error('Add a title or merchant')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Date must be YYYY-MM-DD')
  }
  if (amount && Number.isNaN(Number(amount))) {
    throw new Error('Amount must be a number')
  }
  return {
    title: title || merchant,
    merchant,
    amount,
    currency,
    date,
    notes,
  }
}

async function readIndex(env: Env): Promise<TimelineIndex> {
  const stored = await env.META.get<TimelineIndex>(INDEX_KEY, 'json')
  if (stored?.ids) return stored
  const listed = await env.META.list({ prefix: ITEM_PREFIX })
  const ids = listed.keys.map((key) => key.name.slice(ITEM_PREFIX.length))
  return { ids }
}

async function writeIndex(env: Env, ids: string[]) {
  await env.META.put(INDEX_KEY, JSON.stringify({ ids }))
}

async function getReceipt(env: Env, id: string) {
  return env.META.get<Receipt>(itemKey(id), 'json')
}

async function putReceipt(env: Env, receipt: Receipt) {
  await env.META.put(itemKey(receipt.id), JSON.stringify(receipt))
}

function summarize(receipt: Receipt) {
  return {
    id: receipt.id,
    title: receipt.title,
    merchant: receipt.merchant,
    amount: receipt.amount,
    currency: receipt.currency,
    date: receipt.date,
    updatedAt: receipt.updatedAt,
    thumbKey: receipt.images[0]?.key ?? null,
    imageCount: receipt.images.length,
  }
}

async function listReceipts(env: Env) {
  const index = await readIndex(env)
  const receipts = (
    await Promise.all(index.ids.map((id) => getReceipt(env, id)))
  ).filter((receipt): receipt is Receipt => Boolean(receipt))
  receipts.sort((a, b) => {
    if (a.date === b.date) return b.updatedAt.localeCompare(a.updatedAt)
    return b.date.localeCompare(a.date)
  })
  return receipts.map(summarize)
}

function filesFrom(form: FormData) {
  return form
    .getAll('images')
    .filter((value): value is File => value instanceof File && value.size > 0)
}

async function storeImages(env: Env, receiptId: string, files: File[]) {
  if (files.length > MAX_IMAGES) {
    throw new Error(`Upload at most ${MAX_IMAGES} images`)
  }
  const stored: ReceiptImage[] = []
  for (const file of files) {
    const contentType = file.type || 'application/octet-stream'
    if (!ALLOWED_TYPES.has(contentType) && !contentType.startsWith('image/')) {
      throw new Error(`Unsupported file type: ${contentType}`)
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Each image must be 20 MB or smaller')
    }
    const id = crypto.randomUUID()
    const key = `receipts/${receiptId}/${id}`
    await env.RECEIPTS.put(key, file.stream(), {
      httpMetadata: { contentType },
      customMetadata: { filename: file.name || 'photo', receiptId },
    })
    stored.push({
      id,
      key,
      contentType,
      filename: file.name || 'photo',
      size: file.size,
    })
  }
  return stored
}

async function deleteImages(env: Env, images: ReceiptImage[]) {
  await Promise.all(images.map((image) => env.RECEIPTS.delete(image.key)))
}

async function createReceipt(request: Request, env: Env) {
  const form = await request.formData()
  const draft = normalizeDraft({
    title: asText(form.get('title')),
    merchant: asText(form.get('merchant')),
    amount: asText(form.get('amount')),
    currency: asText(form.get('currency'), 'USD'),
    date: asText(form.get('date')),
    notes: asText(form.get('notes')),
  })
  const files = filesFrom(form)
  if (files.length === 0) {
    return error('Add at least one photo of the receipt', 400)
  }
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  const images = await storeImages(env, id, files)
  const receipt: Receipt = { id, ...draft, createdAt: now, updatedAt: now, images }
  await putReceipt(env, receipt)
  const index = await readIndex(env)
  await writeIndex(env, [id, ...index.ids.filter((existing) => existing !== id)])
  return json(receipt, 201)
}

async function updateReceipt(request: Request, env: Env, id: string) {
  const existing = await getReceipt(env, id)
  if (!existing) return error('Receipt not found', 404)

  const contentType = request.headers.get('content-type') || ''
  let draft = {
    title: existing.title,
    merchant: existing.merchant,
    amount: existing.amount,
    currency: existing.currency,
    date: existing.date,
    notes: existing.notes,
  }
  let added: File[] = []
  let removeIds: string[] = []

  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData()
    draft = normalizeDraft({
      title: asText(form.get('title'), existing.title),
      merchant: asText(form.get('merchant'), existing.merchant),
      amount: asText(form.get('amount'), existing.amount),
      currency: asText(form.get('currency'), existing.currency),
      date: asText(form.get('date'), existing.date),
      notes: asText(form.get('notes'), existing.notes),
    })
    added = filesFrom(form)
    const remove = asText(form.get('removeImageIds'))
    if (remove) removeIds = remove.split(',').map((value) => value.trim()).filter(Boolean)
  } else {
    const body = (await request.json()) as Partial<Receipt> & { removeImageIds?: string[] }
    draft = normalizeDraft({
      title: body.title ?? existing.title,
      merchant: body.merchant ?? existing.merchant,
      amount: body.amount ?? existing.amount,
      currency: body.currency ?? existing.currency,
      date: body.date ?? existing.date,
      notes: body.notes ?? existing.notes,
    })
    removeIds = body.removeImageIds ?? []
  }

  const remaining = existing.images.filter((image) => !removeIds.includes(image.id))
  const removed = existing.images.filter((image) => removeIds.includes(image.id))
  if (remaining.length + added.length === 0) {
    return error('A receipt needs at least one photo', 400)
  }
  if (remaining.length + added.length > MAX_IMAGES) {
    return error(`A receipt can have at most ${MAX_IMAGES} photos`, 400)
  }
  const stored = added.length ? await storeImages(env, id, added) : []
  const receipt: Receipt = {
    ...existing,
    ...draft,
    images: [...remaining, ...stored],
    updatedAt: new Date().toISOString(),
  }
  await putReceipt(env, receipt)
  if (removed.length) await deleteImages(env, removed)
  return json(receipt)
}

async function deleteReceipt(env: Env, id: string) {
  const existing = await getReceipt(env, id)
  if (!existing) return error('Receipt not found', 404)
  await deleteImages(env, existing.images)
  await env.META.delete(itemKey(id))
  const index = await readIndex(env)
  await writeIndex(
    env,
    index.ids.filter((existingId) => existingId !== id),
  )
  return json({ ok: true })
}

async function serveImage(env: Env, key: string) {
  if (!key.startsWith('receipts/') || key.includes('..')) {
    return error('Invalid image key', 400)
  }
  const object = await env.RECEIPTS.get(key)
  if (!object) return error('Image not found', 404)
  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('etag', object.httpEtag)
  headers.set('cache-control', 'private, max-age=3600')
  return new Response(object.body, { headers })
}

async function handleApi(request: Request, env: Env) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/+$/, '') || '/'
  const method = request.method.toUpperCase()

  try {
    if (path === '/api/receipts' && method === 'GET') {
      return json({ receipts: await listReceipts(env) })
    }
    if (path === '/api/receipts' && method === 'POST') {
      return await createReceipt(request, env)
    }

    const receiptMatch = path.match(/^\/api\/receipts\/([^/]+)$/)
    if (receiptMatch) {
      const id = decodeURIComponent(receiptMatch[1])
      if (!isUuid(id)) return error('Invalid receipt id', 400)
      if (method === 'GET') {
        const receipt = await getReceipt(env, id)
        return receipt ? json(receipt) : error('Receipt not found', 404)
      }
      if (method === 'PUT' || method === 'PATCH') {
        return await updateReceipt(request, env, id)
      }
      if (method === 'DELETE') {
        return await deleteReceipt(env, id)
      }
      return error('Method not allowed', 405)
    }

    const imageMatch = path.match(/^\/api\/images\/(.+)$/)
    if (imageMatch && method === 'GET') {
      return await serveImage(env, decodeURIComponent(imageMatch[1]))
    }

    if (path === '/api/health' && method === 'GET') {
      return json({ ok: true })
    }

    return error('Not found', 404)
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Request failed'
    return error(message, 400)
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      return handleApi(request, env)
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
