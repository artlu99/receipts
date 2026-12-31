import { Link, useRouter } from 'one'
import { useEffect, useMemo, useState } from 'react'
import '../components/App.css'
import { formatDay, formatMoney, imageUrl, listReceipts } from '../lib/api'
import { demoSummaries } from '../lib/demo'
import { isScreenshotDemo } from '../lib/preview'
import type { ReceiptSummary } from '../lib/types'
import { cardStyle, pageStyle, primaryButton } from '../components/ui'

export default function TimelinePage() {
  const router = useRouter()
  const demo = isScreenshotDemo()
  const [receipts, setReceipts] = useState<ReceiptSummary[]>(() => (demo ? demoSummaries() : []))
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(() => !demo)

  useEffect(() => {
    if (demo) return
    let cancelled = false
    listReceipts()
      .then((items) => {
        if (!cancelled) setReceipts(items)
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load receipts')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [demo])

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = receipts.filter((receipt) => {
      if (!needle) return true
      return [receipt.title, receipt.merchant, receipt.amount, receipt.date]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
    const map = new Map<string, ReceiptSummary[]>()
    for (const receipt of filtered) {
      const list = map.get(receipt.date) ?? []
      list.push(receipt)
      map.set(receipt.date, list)
    }
    return [...map.entries()]
  }, [query, receipts])

  return (
    <main style={{ ...pageStyle, paddingInline: 16 }}>
      <header style={{ paddingBlock: 18, display: 'grid', gap: 12 }}>
        <p style={{ margin: 0, letterSpacing: 1.4, fontSize: 12, fontWeight: 700 }}>RECEIPTS</p>
        <h1 style={{ margin: 0, fontSize: 34, lineHeight: '40px' }}>Timeline</h1>
        <input
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Search merchant, title, or date"
          style={{
            minHeight: 44,
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            borderRadius: 14,
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: 'light-dark(#d8cbb6, #3a4742)',
            backgroundColor: 'light-dark(#fff, #151c1a)',
            color: 'inherit',
            padding: '10px 12px',
          }}
        />
      </header>

      {loading ? <p>Loading receipts…</p> : null}
      {error ? <p style={{ color: '#c45c36' }}>{error}</p> : null}
      {!loading && !error && groups.length === 0 ? (
        <section style={cardStyle}>
          <h2 style={{ margin: 0 }}>No receipts yet</h2>
          <p style={{ margin: 0 }}>Photograph a receipt from your phone to start the timeline.</p>
        </section>
      ) : null}

      <div style={{ display: 'grid', gap: 22 }}>
        {groups.map(([date, items]) => (
          <section key={date} style={{ display: 'grid', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 15, opacity: 0.72 }}>{formatDay(date)}</h2>
            {items.map((receipt) => (
              <Link
                key={receipt.id}
                href={`/receipt/${receipt.id}`}
                style={{ textDecoration: 'none' }}
              >
                <article
                  style={{
                    ...cardStyle,
                    gridTemplateColumns: '76px 1fr',
                    alignItems: 'center',
                  }}
                >
                  {receipt.thumbKey ? (
                    <img
                      src={imageUrl(receipt.thumbKey)}
                      alt=""
                      style={{
                        width: 76,
                        height: 76,
                        objectFit: 'cover',
                        borderRadius: 14,
                        backgroundColor: '#ddd',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 14,
                        backgroundColor: 'light-dark(#efe6d4, #2a3330)',
                      }}
                    />
                  )}
                  <div style={{ display: 'grid', gap: 4 }}>
                    <strong>{receipt.title}</strong>
                    <span style={{ opacity: 0.72 }}>{receipt.merchant || 'No merchant'}</span>
                    <span>
                      {formatMoney(receipt.amount, receipt.currency) || 'No amount'} · {receipt.imageCount}{' '}
                      photo{receipt.imageCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </article>
              </Link>
            ))}
          </section>
        ))}
      </div>

      <button
        type="button"
        onClick={() => router.push('/new')}
        style={{
          ...primaryButton,
          position: 'fixed',
          right: 16,
          bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
          minWidth: 148,
        }}
      >
        Add receipt
      </button>
    </main>
  )
}
