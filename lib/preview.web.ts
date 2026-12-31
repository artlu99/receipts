export function isScreenshotDemo() {
  try {
    const location = (globalThis as unknown as { location?: { hostname?: string; search?: string } })
      .location
    const host = location?.hostname
    const local = host === '127.0.0.1' || host === 'localhost'
    if (!local || !location?.search) return false
    return new URLSearchParams(location.search).has('screenshots')
  } catch {
    return false
  }
}
