# Design: refine-client-portfolio-filters

## Context

`add-seller-clients-portfolio` shipped the seller portfolio (06e), the
reassignment sheet (06f), the seller-only counter (06) and the client detail
contracts (06c). Reviewing it against `fintera-redesign.pen` and the running app
showed the styling and filter gaps listed in `proposal.md`. Current code:
`src/features/users/pages/clients/index.jsx` renders one seller's portfolio with a
static `Vendedor` chip; `src/features/contracts/pages/index.jsx` builds filters in
state only (`search_term`, `status`, dates) and never reads the query string, so
`?seller_id=` from 06e is ignored. The API already filters `GET /contracts` by
`seller_id` for admins; `GET /contracts/stats` has no such parameter.

## Goals / Non-Goals

**Goals:**

- One portfolio view implementation shared by "one seller" and "all sellers".
- Filters that are visible, removable and reflected in the URL.
- Presentation that matches the frame's tokens instead of ad-hoc grays.

**Non-Goals:**

- No change to portfolio ownership semantics (`users.created_by`) or to
  reassignment rules.
- No dark-mode pass beyond providing a provisional token value.
- No new contracts filters besides the seller one; existing status/date filters
  stay as they are.

## Decisions

### D1 — `GET /users/clients` with an optional seller

Instead of a second endpoint, the existing composition gains an optional creator:
`SellerClients(ctx, sellerID, …)` with `sellerID = 0` meaning all sellers, and
`ListClientsByCreator` making its `created_by` predicate conditional. The handler
exposes `GET /users/clients` (admin group) and keeps `GET /users/:user_id/clients`
unchanged. `seller` is returned only when a seller is in context, so the UI knows
whether to render the per-seller affordances (note, contracts link, reassignment).

Route coexistence is proven by the existing `GET /users/stats` sibling of
`/users/:user_id` in the same engine.

### D2 — One shared view, two routes

`src/features/users/pages/clients/` keeps `portfolioFormat.js` and gains
`ClientsPortfolioView.jsx` with `mode` (`seller` | `all`). Routes:
`/users/clients` (all) and `/users/:id/clients` (seller), both `AdminRoute`.
React Router ranks the static segment first, so `/users/clients` never matches as
an id. The all view renders a `Vendedor` select; the seller view renders the chip
with its remove control. Both render the same chip component so the `x` behaves
identically.

### D3 — Chip with a real remove control

The chip becomes a button-shaped filter: label + `x` icon with an accessible name
("Quitar filtro de vendedor"). Clearing navigates to `/users/clients` preserving
`search_term`, so the admin keeps their query. `Limpiar filtro` stays about the
search box and is rendered only when a search is active.

### D4 — Green note comes from a token, not a literal

The frame uses `#F0FDF4` / `#BBF7D0` / `#166534`. `--color-brand-soft` is
`#DCFCE7`, so a new `--color-brand-faint` token is added in `src/index.css`
(`#F0FDF4` light, `#052E16` provisional for the pending dark pass) plus a
`--color-brand-faint-border` (`#BBF7D0` / `#14532D`). `Banner` gains no new tone:
the note composes `bg-brand-faint border-brand-faint-border text-brand-strong`
with a brand icon and the reassignment link inside, matching the frame.

### D5 — Contracts seller filter is URL-first

`seller_id` (and the existing status/date filters stay in state) is read from and
written to the query string with `useSearchParams`, so the 06e deep link works and
a filtered view is shareable. The select lives in the existing `Filtros` panel
(admin only, options from `GET /sellers`), and an active filter renders a
removable chip outside the panel so it stays visible when collapsed.

### D6 — Stats honor the seller filter

`GET /contracts/stats?seller_id=` applies the same predicate the list uses
(`creator_id = ? OR (seller_id = ? AND assignment_status = accepted)`) to the
status counts, active count, pending balance and overdue aggregates.
`reservations_without_contract` stays global: it counts lots with no contract at
all, which cannot be attributed to a seller. Sellers keep their implicit scope and
the parameter is ignored for them, so no caller can widen another seller's view.

## Risks / Trade-offs

- **All-clients list size** → the view is paginated by the API; the all mode
  requests `per_page=100` like the seller mode and shows the totals from the
  payload. If a deployment grows past that, the pagination control is the
  follow-up already noted in the previous change.
- **Token vs exact hex** → a token keeps dark mode and future reuse cheap, but the
  dark value is provisional until the PR 11 dark pass.
- **Stats semantics** → with a seller filter, `reservations_without_contract` is
  global while the rest is scoped. The label stays truthful ("reservas sin
  contrato") and the tooltip/section keeps its meaning; we deliberately do not
  fake a per-seller number.

## Migration Plan

API first (new optional parameter and endpoint; no behavior removed). The UI works
against the old API for the seller view and only needs the new endpoint for the
all-clients view, which then shows an `ErrorState` with retry. No data migration.
