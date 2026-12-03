# Improve PWA cache policy

## Why

The service worker cache policy added gaps that waste bandwidth, degrade
offline quality, or risk serving stale data:

- Precache omitted `woff2` fonts and `ico` favicons, so an offline cold start
  falls back to system fonts or misses the icon entirely.
- The image runtime rule only matched `png|jpg|gif|svg`, but branding accepts
  JPEG and WebP (`logoRules.js`) and uploads are stored as `.webp` — those
  images never entered the `image-cache`.
- The API `NetworkFirst` rule matched every `/api/v1/` GET, including blob
  downloads (report exports, contract PDFs, payment receipts, historical
  evidence, identity documents). Multi-megabyte binaries evicted the 64-entry
  JSON cache budget.
- Successful writes never cleared `api-cache`, so the offline/slow-network
  fallback could serve pre-mutation GETs for up to 60 seconds.

## What Changes

- Precache patterns add `jpeg`, `webp`, `woff2`, and `ico`.
- Image runtime caching matches `png|jpe?g|gif|svg|webp|avif|ico` (case
  insensitive).
- A `NetworkOnly` rule ahead of the API rule excludes binary download
  endpoints: `/api/v1/reports/*_export`, `/api/v1/reports/*_pdf`,
  `/api/v1/payments/{id}/download_receipt`,
  `/api/v1/historical_sales/{id}/evidence`, `/api/v1/identity_documents/*`,
  and any `?download=1` query.
- `apiClient` purges the `api-cache` Cache Storage entry after any successful
  non-GET response (fire-and-forget, best effort). Cache names are shared
  between `vite.config.js` and `src/lib/apiCache.js`.

## Capabilities

### New

- `offline-caching`: which resources the service worker caches, how long, and
  how writes invalidate cached reads.

## Impact

- Affected code:
  - `vite.config.js` (workbox `globPatterns` and `runtimeCaching`)
  - `src/lib/apiCache.js` (new: cache names + `purgeApiCache`)
  - `src/lib/apiClient.js` (purge after successful writes)
- Affected docs: `documentation/guides/deployment.md`,
  `documentation/architecture/overview.md`.
- Tests: new `src/lib/apiCache.test.js`; new invalidation suite in
  `src/lib/apiClient.test.js`.
- Rollback: revert the three source files; no data migration.
