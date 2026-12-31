import { useState } from 'react'
import { todayInput } from '../lib/api'
import type { Receipt, ReceiptDraft, ReceiptImage } from '../lib/types'
import { FormHeader } from './FormHeader'
import { PhotoPicker } from './PhotoPicker'
import { fieldStyle, inputStyle } from './ui'
import { imageUrl } from '../lib/api'

type ReceiptFormProps = {
  initial?: Receipt
  title: string
  submitLabel: string
  onSubmit: (draft: ReceiptDraft, files: File[], removeImageIds: string[]) => Promise<void>
}

export function ReceiptForm({ initial, title, submitLabel, onSubmit }: ReceiptFormProps) {
  const [draft, setDraft] = useState<ReceiptDraft>({
    title: initial?.title ?? '',
    merchant: initial?.merchant ?? '',
    amount: initial?.amount ?? '',
    currency: initial?.currency ?? 'USD',
    date: initial?.date ?? todayInput(),
    notes: initial?.notes ?? '',
  })
  const [files, setFiles] = useState<File[]>([])
  const [removed, setRemoved] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const keptImages = (initial?.images ?? []).filter((image) => !removed.includes(image.id))

  function set<K extends keyof ReceiptDraft>(key: K, value: ReceiptDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  return (
    <form
      style={{ display: 'grid', gap: 14, minWidth: 0 }}
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        setError('')
        try {
          await onSubmit(draft, files, removed)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Save failed')
        } finally {
          setBusy(false)
        }
      }}
    >
      <FormHeader title={title} submitLabel={submitLabel} busy={busy} />

      <PhotoPicker files={files} onChange={setFiles} />

      {keptImages.length > 0 ? (
        <ExistingImages
          images={keptImages}
          onRemove={(id) => setRemoved((current) => [...current, id])}
        />
      ) : null}

      <label style={fieldStyle}>
        Title
        <input style={inputStyle} value={draft.title} onChange={(event) => set('title', event.currentTarget.value)} />
      </label>
      <label style={fieldStyle}>
        Merchant
        <input
          style={inputStyle}
          value={draft.merchant}
          onChange={(event) => set('merchant', event.currentTarget.value)}
        />
      </label>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(8.5rem, 1fr))',
          gap: 10,
        }}
      >
        <label style={fieldStyle}>
          Amount
          <input
            style={inputStyle}
            inputMode="decimal"
            value={draft.amount}
            onChange={(event) => set('amount', event.currentTarget.value)}
          />
        </label>
        <label style={fieldStyle}>
          Currency
          <input
            style={inputStyle}
            value={draft.currency}
            onChange={(event) => set('currency', event.currentTarget.value.toUpperCase())}
          />
        </label>
      </div>
      <label style={fieldStyle}>
        Date
        <input
          style={inputStyle}
          type="date"
          value={draft.date}
          onChange={(event) => set('date', event.currentTarget.value)}
        />
      </label>
      <label style={fieldStyle}>
        Notes
        <textarea
          style={{ ...inputStyle, minHeight: 96 }}
          value={draft.notes}
          onChange={(event) => set('notes', event.currentTarget.value)}
        />
      </label>

      {error ? <p style={{ color: '#c45c36', margin: 0 }}>{error}</p> : null}
    </form>
  )
}

function ExistingImages({
  images,
  onRemove,
}: {
  images: ReceiptImage[]
  onRemove: (id: string) => void
}) {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {images.map((image) => (
        <figure key={image.id} style={{ margin: 0, display: 'grid', gap: 8 }}>
          <img
            src={imageUrl(image.key)}
            alt={image.filename}
            style={{ width: '100%', borderRadius: 16, backgroundColor: '#ddd' }}
          />
          <button type="button" onClick={() => onRemove(image.id)}>
            Remove photo
          </button>
        </figure>
      ))}
    </div>
  )
}
