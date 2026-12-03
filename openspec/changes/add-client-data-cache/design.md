# Design: add-client-data-cache

## Architecture

- `src/shared/api/queryCache.js` — module-level store:
  - Key: `method + pathname + normalized query params`.
  - Entry: `{ data, expiresAt, promise? }` with an in-flight promise for
    dedup.
  - `useSyncExternalStore`-compatible subscription per key;
    `invalidate(prefix)` drops entries whose key starts with the resource
    prefix (e.g., `/api/v1/projects`).
- `useCachedQuery(key, fetcher, { ttl, staleWhileRevalidate })` hook —
  returns `{ data, error, loading, refetch(force) }`. On mount it serves the
  entry when fresh, revalidates in the background when stale+SWR, and fetches
  blocking otherwise.
- `apiClient` integration: mutation helpers accept an optional
  `invalidate: [prefix]` option; when omitted, the resource root
  (first path segment after `/api/v1/`) is derived automatically. Mutations
  also call `purgeApiCache()` (already shipped in
  `improve-pwa-cache-policy`), so the service-worker fallback and the
  in-memory store clear together.

## Affected modules (adoption order)

1. New: `src/shared/api/queryCache.js`, `src/shared/api/useCachedQuery.js`.
2. Near-static reads: `src/features/seller/api.js` (commission rules),
   `src/features/users/api.js` (stats), `src/features/payments/api.js`
   (stats), `src/features/projects/api.js` (payment instructions).
3. `src/shared/header/NotificationsBell.jsx` (SWR + explicit invalidation on
   mark-as-read / accept assignment).
4. Per-page adoption behind short TTLs: projects, contracts, payments lists —
   each page lists its TTL and invalidation triggers in tasks before flipping.

## Tradeoffs and migration

- Correctness risk is bounded by explicit per-callsite TTLs; default TTL is 0
  (no caching) so opt-in is required everywhere.
- Memory: entries expire and the store caps at a fixed number of keys (LRU),
  sufficient for a session of list payloads.
- No dependency added (AGENTS.md forbids new state libraries without a spec
  change; this is the spec change).
- Rollback is per call site: removing the hook usage returns the page to its
  original fetch-on-mount behavior.
