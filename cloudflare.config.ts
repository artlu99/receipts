import { bindings, defineConfig } from 'cf/config'

import * as entrypoint from './src/worker.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'receipts',
    compatibilityDate: '2026-12-31',
    entrypoint,
    workersDev: true,
    previewUrls: true,
    domains: ['receipts.artlu.xyz'],
    observability: {
      enabled: true,
      logs: { enabled: true, headSamplingRate: 1 },
    },
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      ASSETS: bindings.assets(),
      RECEIPTS: bindings.r2({ name: 'receipts-media' }),
      META: bindings.kv({ id: 'a5fe42b5597a46c4baf4609acbc32c07' }),
    },
  },
})
