import type { OneProjectOptions } from 'one'

export default {
  web: {
    defaultRenderMode: 'spa',
    skewProtection: 'proactive',
  },
  app: { name: 'Receipts' },
  build: {
    securityScan: 'error',
  },
} satisfies OneProjectOptions
