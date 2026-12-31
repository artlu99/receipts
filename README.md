# Receipts

Phone-first PWA for photographing receipts and browsing them on a timeline.

- Frontend: static One app (`one export`)
- Backend: Cloudflare Worker (`src/worker.ts`)
- Photos: R2 bucket `receipts-media`
- Metadata: KV namespace `receipts-meta`
- Deploy: `cf`, configured in `cloudflare.config.ts` (no Wrangler)
- Access: Cloudflare Access on the Worker. The app itself has no login.
- Public landing page: `/welcome` (not behind Access)

## Live

- https://receipts.artlu.xyz
- https://receipts.artlu.workers.dev

`/welcome` is public. Other unauthenticated requests redirect to Cloudflare Access. Sign in with the allowed email.

Refresh landing screenshots with `npm run screenshots`.

## API

- `GET /api/receipts` list timeline
- `POST /api/receipts` create with photos (`multipart/form-data`)
- `GET /api/receipts/:id` read
- `PATCH /api/receipts/:id` update fields, add photos, or remove photos
- `DELETE /api/receipts/:id` delete receipt and R2 objects
- `GET /api/images/:key` serve a stored photo

## Deploy

```bash
npm install
npm run deploy
```

`npm run deploy` exports the One PWA, bundles the Worker, writes `.cloudflare/output/v1/`, and runs `cf deploy --prebuilt`.
