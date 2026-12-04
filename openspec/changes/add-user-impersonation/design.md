# Design: add-user-impersonation

## Context

See proposal.md for motivation. Current state shaping the approach:

- Sessions are JWT-based: `token`, `refresh_token`, `user` live in
  `localStorage`; `AuthContext` hydrates them on mount, auto-refreshes via
  `authApi.refresh` every 5 minutes, and ends the session on the global
  `auth:unauthorized` (401) event. `apiClient` keeps an in-memory token mirror
  (`setAuthToken`) with a `localStorage` fallback for early requests.
- Login already returns `{ token, refresh_token, user }` and the post-login
  landing is resolved by `resolvePostLoginDestination(user)` (admin/seller →
  `/`, honoring `must_change_password`).
- Read caches: in-memory `src/shared/api/queryCache.js` (prefix-invalidated) and
  a service-worker `api-cache` purged by `purgeApiCache()`. `clearQueryCache()`
  already exists for full in-memory purges.
- `/users` row actions already gate admin-only items on the viewer's role;
  `historical` accounts are detected via `isHistoricalPlaceholderEmail`.
- The backend (separate repo) has no impersonation endpoint yet; this change
  defines the contract and builds the frontend against it.

## Goals / Non-Goals

**Goals:**

- Single-level, same-tab admin → active-seller impersonation with a
  recoverable admin session and zero cross-identity cache bleed.
- Frontend degrades gracefully (error toast, session unchanged) when the
  backend endpoint is absent or rejects.

**Non-Goals:**

- Impersonating clients/admins; token handoff to the external customer portal.
- Multi-tab isolation of the impersonated identity (accepted limitation).
- New routes, new guards, TypeScript, or UI/state libraries.

## Decisions

### D1. Endpoint contract: `POST /api/v1/users/:id/impersonate`

Returns the login payload shape `{ token, refresh_token, user }`. Reusing the
login shape lets `AuthContext` apply the same session-publish path with no new
token plumbing; the auto-refresh interval keeps working on the impersonated
session unchanged. Enforced server-side: admin-only (`403`), seller targets
only (`422`), unknown id (`404`); the server MUST write an audit entry.
Chosen over `POST /api/v1/auth/impersonate` because it is a user-management
action scoped to a user resource, matching the existing users API surface.

Wrapper lives in `src/features/auth/api.js` (`authApi.impersonate`) because it
is an authentication operation, not part of the users CRUD surface.

### D2. Session swap in AuthContext (not a dedicated impersonation context)

`AuthContext` gains `impersonate(targetUserId)`, `stopImpersonating()`, and an
`impersonating` boolean state. Rationale: the swap mutates the exact state
(`user`, `token`, `refreshToken`, `setAuthToken`, `localStorage`) that login
already owns; a separate context would duplicate that machinery and risk
divergence. Alternative considered: an `ImpersonationContext` wrapping
`AuthContext` — rejected as indirection without behavior gain.

Swap sequence in `impersonate()` (all after a successful API response):

1. Stash current admin `{ token, refresh_token, user }` under
   `sessionStorage["impersonator_session"]` (survives reloads in the tab, dies
   with the tab — desired: close-tab ends impersonation).
2. Write the returned session into `localStorage` (`token`, `refresh_token`,
   `user`) and publish through the same setters login uses.
3. `clearQueryCache()` + `purgeApiCache()` — the automatic
   `/api/v1/users` prefix invalidation from `apiClient` is not enough: every
   cached read is identity-scoped.
4. Set `impersonating = true`.

`stopImpersonating()` reverses it and adds the R2 guard: after restoring the
stashed admin session, if `isTokenExpired(storedAdminToken)`, call
`refresh(storedAdminRefreshToken)` before publishing; a failed refresh falls
through to normal `logout()`. Both entry points are called from async handlers
that then navigate (`/` for the seller destination via
`resolvePostLoginDestination`; `/users` on return).

On app mount, `impersonating` initializes from the presence of
`sessionStorage["impersonator_session"]` so a reload mid-impersonation keeps the
banner.

### D3. 401 handling with a restore-once guard (R3)

The `auth:unauthorized` listener branches: if `impersonating`, it performs the
restore path once (a `restoreAttemptedRef` prevents re-entrancy from a burst of
parallel 401s) and clears the flag; a later 401 takes the existing `logout()`
path. Toast on auto-restore: "Impersonation ended — session expired."
Alternative considered: always full-logout on 401 — rejected because losing the
admin session while debugging a seller's issue forces a re-login and defeats the
feature's purpose.

`logout()` additionally removes `impersonator_session`, satisfying "sign-out
ends both sessions".

### D4. UI surfaces

- **Users page row menu + RightSidebar drawer**: one shared visibility predicate
  — viewer is admin, target `role === "seller"`, active, not a historical
  placeholder, and not currently impersonating (single-level; a seller session
  can't pass the admin check anyway, so this is defense-in-depth for a future
  admin-target extension). Handler: `confirmDialog` → `impersonate()` → toast →
  navigate. Icon: `faRightToBracket` (free solid; verify import, fallback
  `faArrowRightToBracket` naming per installed FA version).
- **Banner**: rendered inside `Layout.jsx` above the header content (sticky,
  warning tone, high z-index) whenever `impersonating`; shows the impersonated
  name + "Return to admin". Placed in Layout (not HeaderOne) so it appears on
  every shell page including mobile; sign-in/forbidden pages are non-shell and
  impersonation state there means an anomaly — they don't need the banner.

### D5. i18n

Keys under `users.*` (action, confirm title/body, success/error toasts) and
`impersonation.*` (banner text, return, expired notice) in `en.json`/`es.json`.

## Risks / Trade-offs

- [Admin token expired at restore] → R2 refresh-before-publish in
  `stopImpersonating()`; worst case falls back to sign-in.
- [401 storm during swap race] → restore-once ref guard (D3); the second
  identity's failures never clobber the stash because stash removal only
  happens on completed restore or logout.
- [Other tabs share `localStorage` and silently adopt the seller identity] →
  documented limitation; banner appears there after reload; backend audit
  records the true actor per request regardless.
- [SessionStorage stash lost on tab close] → acceptable: admin re-signs in;
  avoids resurrecting stale admin sessions (privacy win over `localStorage`).
- [Backend endpoint not yet deployed] → frontend shows an error toast and keeps
  the admin session; feature silently unusable until backend lands. No partial
  state because the stash is written only after API success.
- [Impersonated seller changing their password changes the real seller's
  password] → faithful to impersonation; noted in QA docs and the confirm
  dialog copy.

## Migration Plan

Frontend deploys independently; without the backend endpoint, the action simply
errors. Coordinate release after the backend lands the endpoint + audit entry.
Rollback = revert frontend commit; no data or storage migrations (the stash key
is ignored by older builds).

## Open Questions

- Whether the backend embeds the impersonator's id as a JWT claim (e.g. `act`) —
  does not change frontend work; audit is server-side either way.
