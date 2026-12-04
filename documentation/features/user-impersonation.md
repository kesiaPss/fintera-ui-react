# User impersonation (Log in as)

Admins can temporarily sign in as an **active seller** from the Users page to
reproduce support cases, verify UX issues, and see exactly what that seller
sees. The swap happens in the same browser tab and is always visible and
reversible.

_Note para traducción: los textos de la interfaz viven en `src/locales/en.json`
y `src/locales/es.json` (claves `users.loginAs*`, `users.impersonation*` e
`impersonation.*`). Esta guía documenta el comportamiento; la localized UI ya
cubre los strings del flujo._

## Entry points

- `/users` row actions menu → **Log in as** (per-row ⋮ menu).
- User detail drawer (row click) → **Log in as** button in the action area.

Both are gated by the shared predicate
`src/features/users/utils/impersonation.js`.

## Who can be impersonated

The option appears **only** when:

| Condition | Result |
| --- | --- |
| Viewer is `admin` and not already impersonating | shown |
| Target role is `seller` and status is active | shown |
| Target is another admin, a client (`user`), inactive, or a historical placeholder | hidden |
| Target is the viewer themselves | hidden |

Sellers and clients never see the action. Impersonation is **single-level**: a
seller session cannot re-impersonate, and the action is hidden while
impersonating (defense in depth for a future admin-target extension).

## Flow

1. Admin clicks **Log in as** → confirmation dialog (the only way to start; no
   keyboard shortcut).
2. The app calls `POST /api/v1/users/:id/impersonate` (admin-only, audited
   server-side; returns the same `{ token, refresh_token, user }` shape as
   login).
3. On success the admin session is stashed in
   `sessionStorage["impersonator_session"]`, the seller session is published,
   and **all caches are purged** (in-memory query cache + service-worker API
   cache) so neither identity ever reads the other's cached data.
4. The app lands on the destination the seller would reach after a normal
   sign-in (`/`, or their security page if `must_change_password`).
5. A persistent sticky banner at the top of every page reads
   **"You are signed in as {name}"** with a **Return to admin** control.
6. **Return to admin** restores the stashed session (refreshing it first if the
   admin token expired while away) and navigates back to `/users`.

## Failure behavior

- **Dialog cancelled** → nothing happens; no request is sent.
- **Server rejects** (not admin, ineligible target, endpoint not deployed yet)
  → error toast; the admin session is untouched. The stash is written only
  after the server approves, so rejections leave no partial state.
- **401 while impersonating** → the impersonated session is dropped and the
  admin session is restored **once** (a burst of parallel 401s cannot re-enter
  the restore); an info toast explains the impersonation ended. A subsequent
  401 after the restore behaves normally and ends the whole session.
- **Sign out while impersonating** → both sessions are cleared.
- **Close the tab** → the stashed admin session dies with `sessionStorage`;
  re-signin required. (Intentional: an impersonated login must not resurrect an
  admin session later.)

## Security notes

- The action is a convenience gate only; the backend MUST enforce
  admin-only access and write an audit entry for every impersonation. The
  server (not the UI) is the source of truth for who acted.
- Actions taken while impersonating run under the seller's own permissions —
  destructive actions are intentionally NOT hidden so support can reproduce
  real seller experiences.
- **Caveat:** the impersonated user changing their own password changes the
  real seller's password. This is by design, not a bug.

## QA scenarios

1. **Happy path** — admin logs in, opens `/users`, ⋮ on an active seller →
   **Log in as** → confirm → seller lands on `/`, banner shows the seller's
   name. Click **Return to admin** → back on `/users` as the admin, with a
   success toast, without re-entering credentials.
2. **Gating matrix** — verify **Log in as** is absent for: another admin, a
   client, an inactive seller, a historical placeholder, and (as a seller or
   client viewer) every row.
3. **Cancel keeps session** — open the dialog and cancel; no network request
   fires (check devtools) and the session is unchanged.
4. **Server rejection** — with the backend endpoint unavailable (or a 403
   fixture), confirm the error toast appears and the admin session survives.
5. **401 auto-restore** — while impersonating, force a request to return 401
   (expire the seller token); the banner disappears, the admin session is
   restored, one info toast appears, and no repeated restore loop occurs.
6. **Sign out while impersonating** — signing out clears both
   `localStorage` session keys and the `sessionStorage` stash.
7. **Cache isolation** — impersonate a seller who shares a resource with the
   admin (e.g. `/users` list counts); after the swap, no pre-swap data renders
   from cache, and the same holds after returning to admin.

## Implementation map

| Concern | Location |
| --- | --- |
| Endpoint wrapper | `src/features/auth/api.js` |
| Session swap/restore, 401 branching | `src/contexts/AuthContext.jsx` |
| Gating predicate | `src/features/users/utils/impersonation.js` |
| Row menu + confirm flow | `src/features/users/pages/index.jsx` |
| Drawer button | `src/features/users/components/RightSidebar.jsx` |
| Banner | `src/shared/layout/Layout.jsx` |
| Behavior contract | `openspec/specs/authentication/spec.md`, `openspec/specs/users/spec.md` |
