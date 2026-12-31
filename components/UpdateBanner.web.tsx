import { useEffect, useState } from 'react'

export function UpdateBanner() {
  const [version, setVersion] = useState<string | null>(null)

  useEffect(() => {
    const onUpdate = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail?.version : undefined
      setVersion(typeof detail === 'string' ? detail : 'ready')
    }
    globalThis.addEventListener('one-version-update', onUpdate)
    return () => globalThis.removeEventListener('one-version-update', onUpdate)
  }, [])

  if (!version) return null

  return (
    <div
      role="status"
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        zIndex: 20,
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        alignItems: 'center',
        padding: '12px 14px',
        borderRadius: 16,
        backgroundColor: '#1c2a26',
        color: '#f7f1e4',
      }}
    >
      <span>A new version is ready.</span>
      <button
        type="button"
        onClick={() =>
          (globalThis as unknown as { location: { reload: () => void } }).location.reload()
        }
        style={{
          minHeight: 40,
          borderWidth: 0,
          borderRadius: 12,
          padding: '8px 12px',
          fontWeight: 700,
          backgroundColor: '#c45c36',
          color: '#fffaf1',
        }}
      >
        Reload
      </button>
    </div>
  )
}
