# Tasks: improve-pwa-cache-policy

## 1. Shared cache names and purge helper

- [x] 1.1 Create `src/lib/apiCache.js` with `API_CACHE_NAME`,
      `IMAGE_CACHE_NAME`, and best-effort `purgeApiCache()`.
- [x] 1.2 Add `src/lib/apiCache.test.js` (empties cache, no Cache Storage,
      open/delete failures swallowed).

## 2. Service worker policy (`vite.config.js`)

- [x] 2.1 Extend `globPatterns` with `jpeg`, `webp`, `woff2`, `ico`.
- [x] 2.2 Widen the image runtime pattern to
      `png|jpe?g|gif|svg|webp|avif|ico` (case-insensitive) and use
      `IMAGE_CACHE_NAME`.
- [x] 2.3 Add a `NetworkOnly` rule before the API rule for
      `reports/*_export|*_pdf`, `payments/{id}/download_receipt`,
      `historical_sales/{id}/evidence`, `identity_documents/`, `?download=1`.
- [x] 2.4 Use `API_CACHE_NAME` in the `NetworkFirst` rule.

## 3. Write-through invalidation (`src/lib/apiClient.js`)

- [x] 3.1 Call `purgeApiCache()` after successful non-GET responses (all
      response modes).
- [x] 3.2 Extend `src/lib/apiClient.test.js`: POST 201 and PUT (raw mode)
      purge; GET, 4xx, and 5xx do not.

## 4. Verification and docs

- [x] 4.1 `npm run build`; confirm `dist/sw.js` precaches fonts and contains
      the NetworkOnly rule before the API rule.
- [x] 4.2 Update `documentation/guides/deployment.md` (PWA section) and
      `documentation/architecture/overview.md` (Build and PWA).
- [x] 4.3 `npm run verify`.
