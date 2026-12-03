# Add in-memory client data cache

## Why

Every page fetches its data in a `useEffect` on mount (projects, contracts,
payments, users, audits, dashboard, analytics, financing). Navigating away and
back refetches everything; components like `NotificationsBell` and
`SellerDashboard` repeat the same requests on every mount, and near-static
data (commission rules, payment instructions, bank accounts) is re-requested
constantly. The service worker's `NetworkFirst` rule does not help here: while
online it always hits the network first, so it adds no speed and removes no
requests.

## What Changes

- A shared data-fetch hook (`useCachedQuery`) in `src/shared/api/` with:
  - In-memory store keyed by endpoint + params, TTL per call site.
  - In-flight deduplication (concurrent identical calls share one request).
  - Stale-while-revalidate option: serve cached data immediately, refresh in
    the background.
  - Manual invalidation by key prefix, reusing the write paths in
      `apiClient` (mutations already know which resource they touched).
- Gradual adoption, starting with low-risk near-static reads:
  1. `sellerApi.getCommissionRulesCached` (TTL ~5 min).
  2. `usersApi.getStatsCached`, `paymentsApi.getStatsCached` (TTL ~60 s).
  3. Notification bell list + pending assignments (deduped, TTL 15 s,
      invalidated by the notification/assignment writes).
  - Lists with user-supplied filters (projects, contracts, payments) adopt
    SWR with short TTLs in a follow-up phase per page.
- No new state library: a small module-level store + `useSyncExternalStore`,
  consistent with AGENTS.md (React 19, no added dependencies).

## Capabilities

### New

- `client-data-cache`: in-memory freshness, deduplication, and invalidation
  semantics for API reads made by the running app.

## Impact

- Affected code: new `src/shared/api/queryCache.js` + hook; call sites adopt
  opt-in per page; `src/lib/apiClient.js` may expose a resource-prefix hint on
  mutations for targeted invalidation.
- Tests: unit tests for the store (TTL, dedup, invalidation, SWR) and per-page
  behavior tests at each adoption step.
- Risk: cached reads can surface stale data — every adopter must be listed in
  tasks with its TTL and invalidation trigger; page-level refresh buttons keep
  a force-reload path.
- Rollback: revert the hook usage per page; the store is additive.
