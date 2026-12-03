# Design: improve-pwa-cache-policy

## Affected modules

- `vite.config.js` — `pwaConfig.workbox`: `globPatterns`, `runtimeCaching`
  order and patterns. Cache names are imported from `src/lib/apiCache.js` so
  the page-side purge and the SW rule cannot drift apart.
- `src/lib/apiCache.js` — new module exporting `API_CACHE_NAME`,
  `IMAGE_CACHE_NAME`, and `purgeApiCache()`. Node-safe at import time (the
  `caches` global is only touched inside the function), which lets the Vite
  config import it.
- `src/lib/apiClient.js` — `request()` calls `purgeApiCache()` after the 401
  branch when `response.ok && config.method !== "GET"`. Fire-and-forget: the
  caller never awaits cache storage.

## Key decisions

1. **Rule ordering in `runtimeCaching`.** Workbox uses the first matching
   route, so the `NetworkOnly` binary rule must precede the catch-all
   `/api/v1/` `NetworkFirst` rule.
2. **Blob exclusion by URL shape, not by content type.** `generateSW` mode
   cannot register callback matchers, so the pattern encodes the known
   download endpoints (`*_export`, `*_pdf`, `download_receipt`, `evidence`,
   `identity_documents/`, `?download=1`). New blob endpoints must be added to
   the pattern; noted in `deployment.md`.
3. **Full purge instead of per-resource invalidation.** The API cache is a
   64-entry / 60 s performance fallback, not the offline data source — online
   reads always hit the network first under `NetworkFirst`. Dropping the whole
   cache after a write therefore has negligible cost and eliminates stale-fallback
   risk entirely. A future per-resource scheme can replace it without changing
   observable behavior.

## Tradeoffs / rollback

- Tradeoff: frequent writes (e.g., marking notifications read) clear the cache
  more often; only the offline/timeout fallback is affected, never online
  freshness.
- Rollback: revert `vite.config.js`, `src/lib/apiClient.js`, and delete
  `src/lib/apiCache.js` (+ tests). No persisted format changes.
