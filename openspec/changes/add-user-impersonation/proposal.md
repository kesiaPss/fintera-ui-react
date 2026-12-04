# Proposal: add-user-impersonation

## Why

Administrators currently cannot see the application the way a seller does, which
makes it hard to reproduce seller-reported issues, verify UX problems, and
validate permissions support tickets. A "Log in as" option on the `/users` page
lets an admin temporarily assume an active seller's session in the same browser
tab, with a clear, persistent indicator and a one-click return to the admin
session.

## What Changes

- Admins gain a new **"Log in as" action** on the `/users` page (row actions
  menu and user detail drawer) for **active sellers only**. The action is hidden
  for clients (role `user`), other admins, inactive users, and historical
  placeholder accounts, and for non-admin viewers.
- Starting impersonation requires an explicit confirmation dialog; on confirm,
  the app calls the backend impersonation endpoint and swaps the session in
  place (the admin session is stashed in `sessionStorage`).
- While impersonating, a **persistent banner** shows the impersonated seller's
  name with a **"Return to admin"** control that restores the admin session and
  returns to `/users`.
- Session lifecycle changes: an API `401` received while impersonating restores
  the admin session once instead of logging out (a second `401` after restore
  ends the session normally); `logout` while impersonating ends both sessions;
  all cached API data is purged on swap and on restore.
- New API contract for the backend: `POST /api/v1/users/:id/impersonate`
  (admin-only, audited server-side) returning the same login payload shape
  (`token`, `refresh_token`, `user`).

## Capabilities

### New Capabilities

_None. Impersonation extends the existing authentication session model and the
users management surface rather than introducing a separate capability._

### Modified Capabilities

- `authentication`: New requirement for the impersonation session lifecycle
  (swap, banner state, restore on 401, logout semantics, cache purge); amended
  "Unauthorized responses end the session" requirement with the
  impersonating-restore exception.
- `users`: New requirement for the admin "Log in as" action, its role/status
  gating, confirmation, and post-impersonation navigation.

## Impact

- **Frontend**: `src/contexts/AuthContext.jsx` (impersonate/stop/`impersonating`
  flag, 401 handling), `src/features/auth/api.js` (endpoint wrapper),
  `src/features/users/pages/index.jsx` (menu item + confirm),
  `src/features/users/components/RightSidebar.jsx` (drawer action),
  `src/shared/layout/Layout.jsx` (persistent banner), `src/lib/apiCache` /
  `src/shared/api/queryCache` (full purge on identity change),
  `src/locales/en.json` / `src/locales/es.json`.
- **Backend (contract only, not in this repo)**: new admin-only, audited
  impersonation endpoint; the frontend degrades gracefully (error toast) if the
  endpoint is unavailable.
- **Tests**: AuthContext lifecycle tests, Users page gating matrix, banner
  render/restore tests.
- **Docs**: `documentation/features/user-documentation.md` (or the users feature
  doc), QA scenarios.
- **Known limitations (accepted)**: `localStorage` is shared across same-origin
  tabs, so open back-office tabs adopt the impersonated identity on their next
  requests; closing the tab drops the stashed admin session and requires
  re-signin; impersonation is single-level (a seller cannot re-impersonate).
