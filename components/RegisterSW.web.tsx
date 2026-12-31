import { useEffect } from 'react'

const POLL_MS = 60_000

type ServiceWorkerLike = {
  register: (url: string) => Promise<{
    update: () => Promise<unknown>
    addEventListener: (type: string, listener: () => void) => void
    waiting?: { postMessage: (data: string) => void } | null
  }>
  addEventListener: (type: string, listener: () => void) => void
}

function announceUpdate(version: string) {
  const EventCtor = (
    globalThis as unknown as {
      CustomEvent: new (type: string, init: { detail: { version: string } }) => Event
    }
  ).CustomEvent
  globalThis.dispatchEvent(new EventCtor('one-version-update', { detail: { version } }))
}

export function RegisterSW() {
  useEffect(() => {
    const workers = (navigator as Navigator & { serviceWorker?: ServiceWorkerLike }).serviceWorker
    let currentVersion: string | null = null
    let refreshing = false

    const poll = () => {
      fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
        .then((response) => (response.ok ? response.json() : null))
        .then((body: { version?: string } | null) => {
          const version = body?.version
          if (!version) return
          if (currentVersion && currentVersion !== version) announceUpdate(version)
          currentVersion = currentVersion ?? version
        })
        .catch(() => {})
    }

    poll()
    const timer = globalThis.setInterval(poll, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') poll()
    }
    document.addEventListener('visibilitychange', onVisible)

    if (workers) {
      workers.addEventListener('controllerchange', () => {
        if (refreshing) return
        refreshing = true
        ;(globalThis as unknown as { location: { reload: () => void } }).location.reload()
      })

      workers
        .register('/sw.js')
        .then((registration) => {
          const updateWorker = () => {
            registration.update().catch(() => {})
          }
          updateWorker()
          const workerTimer = globalThis.setInterval(updateWorker, POLL_MS)
          const onWorkerVisible = () => {
            if (document.visibilityState === 'visible') updateWorker()
          }
          document.addEventListener('visibilitychange', onWorkerVisible)
          registration.addEventListener('updatefound', () => {
            registration.waiting?.postMessage('SKIP_WAITING')
          })
          globalThis.addEventListener('beforeunload', () => globalThis.clearInterval(workerTimer))
        })
        .catch(() => {})
    }

    globalThis.addEventListener('beforeunload', () => {
      globalThis.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    })
  }, [])
  return null
}
