# Tasks: add-user-impersonation

## 1. API surface

- [x] 1.1 Add `authApi.impersonate(userId)` (`POST /api/v1/users/:id/impersonate` via `apiClient`) in `src/features/auth/api.js`; verify with a unit test asserting endpoint and payload (or covered by 2.1 tests mocking this wrapper).

## 2. Auth context lifecycle

- [x] 2.1 Implement `impersonate()` in `src/contexts/AuthContext.jsx`: stash admin session to `sessionStorage["impersonator_session"]` only after API success, publish returned session, `clearQueryCache()` + `purgeApiCache()`, set `impersonating` state; verify with context tests for the swap order and stash contents.
- [x] 2.2 Implement `stopImpersonating()` with the expired-token guard (restore stash, `refresh()` if `isTokenExpired`, else `logout()` on refresh failure) and clear the stash + caches; verify with tests for valid-token restore, expired-token refresh restore, and failed-refresh logout.
- [x] 2.3 Hydrate `impersonating` on mount from `sessionStorage["impersonator_session"]` presence; verify with a test that a pre-seeded stash yields `impersonating: true` after mount.
- [x] 2.4 Branch the `auth:unauthorized` handler: while impersonating, restore-once via a ref guard (notify with a toast event or flag the context so the UI can toast); otherwise keep current logout behavior; second 401 after restore logs out; verify with tests simulating 401 bursts during impersonation.
- [x] 2.5 Extend `logout()` to remove `sessionStorage["impersonator_session"]`; verify with a test asserting both storages cleared when signing out while impersonating.

## 3. Users page entry points

- [x] 3.1 Extract a shared `canImpersonate(viewer, target)` predicate (admin viewer, seller role, active, not historical placeholder, not already impersonating) in `src/features/users/`; verify with a small unit test over the gating matrix.
- [x] 3.2 Add the "Log in as" item to `buildMenuItems` in `src/features/users/pages/index.jsx` with `confirmDialog` → `impersonate()` → toast → `resolvePostLoginDestination` navigation (external destination guard: not expected for sellers; internal navigate), including the server-rejection toast path; verify with page tests covering visible/hidden per the matrix and confirm/cancel/reject flows.
- [x] 3.3 Add an `onImpersonate` action button to `src/features/users/components/RightSidebar.jsx` rendered only when the predicate passes; wire from the users page; verify with the existing RightSidebar test suite extended for show/hide.

## 4. Impersonation banner

- [x] 4.1 Render a sticky warning banner in `src/shared/layout/Layout.jsx` when `impersonating`: impersonated user's name + "Return to admin" calling `stopImpersonating()` then navigating to `/users` with a toast; verify with Layout tests for presence/absence and the return flow.

## 5. Internationalization

- [x] 5.1 Add all new keys (`users.loginAs`, confirm title/body, toasts, `impersonation.*` banner strings) to `src/locales/en.json` and `src/locales/es.json`; verify no `t()` key used in code is missing from either file (grep or a keys-parity test if one exists).

## 6. Verification & docs

- [x] 6.1 Run `npm run lint` and `npm run test:run`; all suites pass, including existing perf tests.
- [x] 6.2 Run `npm run verify` (lint + test:run + build) and report the result.
- [x] 6.3 Update `documentation/features/user-documentation.md` (or the users feature doc) with the impersonation flow, gating, banner, and the password-change caveat; add QA scenarios (impersonate active seller happy path, hidden for client/admin/inactive/historical, cancel keeps session, 401 auto-restore, tab-close loses stash); verify docs render/wording by review.
- [x] 6.4 Validate specs: `openspec validate --specs` and `openspec validate add-user-impersonation` pass.
