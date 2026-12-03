# Tasks: add-client-data-cache

## 1. Cache store and hook

- [x] 1.1 Create `src/shared/api/queryCache.js` (keyed store, TTL, in-flight
      dedup, LRU cap, `invalidate(prefix)`).
- [x] 1.2 Create `src/shared/api/useCachedQuery.js` with
      `{ data, error, loading, refetch(force) }` and SWR mode.
- [x] 1.3 Unit tests: fresh/stale/expiry, dedup, invalidation, error while
      cached.

## 2. apiClient integration

- [x] 2.1 Support an optional `invalidate: [prefix]` mutation option in
      `src/lib/apiClient.js`; derive the resource root by default.
- [x] 2.2 Wire mutation invalidation into `queryCache` alongside
      `purgeApiCache()`.
- [x] 2.3 Tests in `src/lib/apiClient.test.js` for prefix derivation.

## 3. Adoption — near-static reads

- [x] 3.1 Commission rules (`sellerApi.getCommissionRulesCached`, TTL 5 min):
      consumers `CommissionRulesSheet`, historical-sale form. Invalidation:
      rules/exception writes derive `/api/v1/commissions`.
- [x] 3.2 User stats (`usersApi.getStatsCached`, TTL 60 s): consumer users
      list. Invalidation: user writes derive `/api/v1/users`.
- [x] 3.3 Payment stats (`paymentsApi.getStatsCached`, TTL 60 s): consumers
      payments list, analytics overview, seller dashboard. Invalidation:
      payment writes derive `/api/v1/payments`.
- [x] 3.4 Payment instructions (`projectsApi.listPaymentInstructionsCached`,
      TTL 5 min): consumers payment-instructions page, project detail.
      Invalidation: instruction/project writes derive `/api/v1/projects`.

## 4. Adoption — components

- [x] 4.1 `NotificationsBell`: TTL 15 s deduped list + pending assignments;
      invalidation: mark-as-read/mark-all derive `/api/v1/notifications`;
      `acceptAssignment` explicitly invalidates `/api/v1/assignments` +
      `/api/v1/notifications`.
- [x] 4.2 Behavior tests per component for cache reuse and invalidation
      (`NotificationsBell.test.jsx` cache describe; stale/error semantics in
      `useCachedQuery.test.jsx`).

## 5. Adoption — list pages

- [x] 5.1 Projects list (SWR, TTL 30 s). Triggers: project create/update/
      delete/publish/import/lots writes derive `/api/v1/projects`.
- [x] 5.2 Contracts list (SWR, TTL 30 s). Triggers: contract writes derive
      `/api/v1/contracts`; `projectsApi.createContract` explicitly
      invalidates projects + contracts; `refreshTrigger > 0` forces past the
      cache.
- [x] 5.3 Payments list (SWR, TTL 30 s). Triggers: approve/reject/
      upload_receipt explicitly invalidate payments + contracts;
      `refreshTrigger > 0` forces.

## 6. Verification and docs

- [x] 6.1 `npm run verify`.
- [x] 6.2 Document the hook and TTL/invalidation rules in
      `documentation/architecture/overview.md`.
