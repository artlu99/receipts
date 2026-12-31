import { useParams, useRouter } from 'one'
import { useEffect, useState } from 'react'
import { FormHeader } from '../../components/FormHeader'
import { ReceiptForm } from '../../components/ReceiptForm'
import { cardStyle, pageStyle } from '../../components/ui'
import { deleteReceipt, formatDay, formatMoney, getReceipt, imageUrl, updateReceipt } from '../../lib/api'
import { demoReceipt } from '../../lib/demo'
import { isScreenshotDemo } from '../../lib/preview'
import type { Receipt } from '../../lib/types'

export default function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const demo = isScreenshotDemo()
  const [receipt, setReceipt] = useState<Receipt | null>(() => (demo && id ? demoReceipt(id) : null))
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id || demo) return
    getReceipt(id)
      .then(setReceipt)
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load receipt'))
  }, [demo, id])

  if (!id) {
    return (
      <main style={{ ...pageStyle, paddingInline: 16 }}>
        <p>Missing receipt id.</p>
      </main>
    )
  }

  return (
    <main style={{ ...pageStyle, paddingInline: 16 }}>
      {editing ? null : <FormHeader title={receipt?.title ?? 'Receipt'} />}

      {error ? <p style={{ color: '#c45c36' }}>{error}</p> : null}
      {!receipt && !error ? <p>Loading…</p> : null}

      {receipt && !editing ? (
        <section style={{ display: 'grid', gap: 14 }}>
          <article style={cardStyle}>
            <strong>{receipt.merchant || 'No merchant'}</strong>
            <span>{formatDay(receipt.date)}</span>
            <span>{formatMoney(receipt.amount, receipt.currency) || 'No amount'}</span>
            {receipt.notes ? <p style={{ margin: 0 }}>{receipt.notes}</p> : null}
          </article>
          {receipt.images.map((image) => (
            <img
              key={image.id}
              src={imageUrl(image.key)}
              alt={image.filename}
              style={{ width: '100%', borderRadius: 18, backgroundColor: '#ddd' }}
            />
          ))}
          <button type="button" onClick={() => setEditing(true)}>
            Edit receipt
          </button>
          {confirmDelete ? (
            <div style={{ display: 'grid', gap: 8 }}>
              <p style={{ margin: 0 }}>Delete this receipt and its photos?</p>
              <button
                type="button"
                onClick={async () => {
                  await deleteReceipt(receipt.id)
                  router.replace('/')
                }}
              >
                Yes, delete
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)}>
                Keep receipt
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)}>
              Delete receipt
            </button>
          )}
        </section>
      ) : null}

      {receipt && editing ? (
        <ReceiptForm
          initial={receipt}
          title={receipt.title}
          submitLabel="Update receipt"
          onSubmit={async (draft, files, removeImageIds) => {
            const next = await updateReceipt(receipt.id, draft, files, removeImageIds)
            setReceipt(next)
            setEditing(false)
          }}
        />
      ) : null}
    </main>
  )
}
