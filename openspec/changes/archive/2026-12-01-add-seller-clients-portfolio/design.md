# Design: add-seller-clients-portfolio

## Context

See `proposal.md` for motivation. Current state:

- **API** (`FinteraAPI`): `GET /users` decorates every row with `clients_count`
  from `CountActiveClientsByCreator` (active clients grouped by `users.created_by`),
  regardless of role; `score_metrics` is already seller-only and is the pattern to
  follow. `GET /users/:id/contracts` already returns `ContractResponse[]` with
  `id`, `status`, `lot_name`, `project_name` — enough for `#16 · Lote 011 · Mar de
  Plata`. Contract statuses are `pending|submitted|approved|signed|rejected|cancelled|closed`;
  lots carry `available|reserved|financed|fully_paid|active`. `UserResponse` has no
  creator fields. There is no portfolio listing or reassignment endpoint.
- **UI** (`FinteraUI`): `/users` renders a plain-text count for every role; the
  detail drawer (`RightSidebar`) shows a `Clientes:` contact row; neither
  `/users/:id/clients` nor a reassign sheet exists. Guards: `AdminRoute` is the
  right one (this is an admin surface, not the seller's own workspace).

## Goals / Non-Goals

**Goals:**

- Portfolio semantics match the redesign: seller-only counts, stacked contract
  lines, derived per-client state, auditable reassignment of `created_by` only.
- Reuse existing primitives (`Table`, `Chip`, `Pagination`, sheet patterns) and
  existing endpoints where they suffice.

**Non-Goals:**

- No seller-side changes (`/vendedor/clientes` keeps `my_clients=1`).
- No change to contract, payment or commission attribution when clients move.
- No new audit model; reuse `AuditService.Log`.

## Decisions

### D1 — Portfolio source: `users.created_by`

A seller's portfolio is the clients they registered (`role=user`,
`created_by = seller`). Alternative considered — including clients reached through
`contracts.seller_id` — was rejected: it double-counts clients whose contracts
already moved sellers, and reassignment of `seller_id` is out of contract scope.
The mock's mixed `Creado por` rows are treated as mock noise. This matches the
existing `my_clients=1` filter, so the seller workspace and admin portfolio agree.

### D2 — One composed endpoint for the portfolio

`GET /users/:id/clients` (admin) returns rows + a `summary` block
(`clients`, `contracts`, `in_reservation`, `prospects`). Composition happens in a
new `SellerClientService` (or a method on `UserService`) that runs, for one page of
clients: a contract fetch by applicant id (`contracts WHERE applicant_user_id IN
(...) AND status IN (pending,submitted,approved,signed)` with lot + project joins),
a reserved-lot fetch (`lots WHERE status = reserved AND reserved_by/contract link`),
and an overdue check (scheduled payments past due on approved/signed contracts).
Pagination + `search_term` (name/email/lot) happen in SQL; the summary counts the
full portfolio, not the current page, so the header subtotal stays honest under
search. Alternative — composing four requests client-side — was rejected for the
same reasons the seller client list already centralizes: N+1 and stale totals.

### D3 — Derived state on the API, not the UI

The `state` field (`active|mora|reservation|prospect`) is computed server-side so
the subtotal, the chips and any future export agree. UI maps state → tone
(`success`, `danger`, `violet`, `neutral`).

### D4 — Reassignment endpoint

`POST /users/:id/clients/reassign` with `{target_seller_id, client_ids, reason?}`.
Registered in the existing admin route group in `cmd/api/main.go`, so the caller is
already an admin. Validates: target is an active seller, every client id currently
has `created_by = :id`. The update writes `created_by`, then one audit row per
moved client (`REASSIGN`, `User`, details with origin/target/reason) via
`AuditService.Log`. Returns `{reassigned, remaining}` so the UI refreshes the list
and toast without refetching counts separately. Chosen over a bulk `PATCH /users`
because the audit trail is per client and the ownership precondition needs a
dedicated check.

The owner predicate stays in the `UPDATE ... WHERE created_by = origin` clause, so
a client moved by a concurrent request is skipped rather than stolen from its new
owner; the UI compares `reassigned` with the selection and warns on a partial move.

### D4b — Registering a client from the portfolio

The 06e header offers `Nuevo cliente`, so `POST /users` accepts an optional
`seller_id` (admin only, validated as an active seller) and records it as the
client's `created_by`. Without it the created client would land in the admin's
book and never appear on the portfolio page. The UI returns to `/users/:id/clients`
after the create so the new row is visible.

### D5 — Detail drawer data

The drawer already receives the full user object from the list. It fetches
`GET /users/:id/contracts` (exists) for the contracts section and the count, and
uses new `creator` fields (`creator_id`, `creator_name`, `creator_role`) added to
the user detail payload for the `Creado por` block. `clients_count` stays on the
payload but the drawer no longer renders it for clients.

### D6 — `seller_id` filter on contracts list

Admin `GET /contracts?seller_id=<id>` filters on `contracts.seller_id` with
accepted assignment, mirroring the existing seller-scope predicate
(`creator_id = ? OR (seller_id = ? AND assignment_status = accepted)`) so the
"Ver contratos del vendedor →" link lands on the same set the seller sees.

### D7 — UI routing

New route `/users/:id/clients` (lazy, `AdminRoute`) in `src/routes.jsx`, page at
`src/features/users/pages/clients/index.jsx`, sheet at
`src/features/users/components/ReassignClientsSheet.jsx` built on the shared
`Dialog` primitive (the redesign requires one overlay implementation; the users
page keeps its existing drawer for 06c).

The target hint uses `clients_count` from `GET /sellers`. The per-project
"available lots" half of the mock line (`Daniela tiene 5 clientes y 3 lotes
disponibles en Costamar`) is deferred: computing it needs a project-scoped lot
availability query per seller, which is out of scope for this change.

## Risks / Trade-offs

- **Overdue computation cost on the portfolio page** → limit the overdue query to
  the client ids of the current page; the summary's `mora`-driven counts reuse the
  same bounded query set (states only need the per-client result).
- **Mock vs. model mismatch on `Creado por`** → spec fixes `created_by` as the
  source of truth; the row still displays the real creator, so mixed values simply
  disappear from a single seller's list.
- **Reassign races** (client already moved between load and submit) → the endpoint
  filters on `created_by = origin` and returns the actual `reassigned` count; the UI
  shows a warning when it is lower than the selection.
- **Historical clients** (`historical_client=true`) may appear in portfolios →
  they are filtered out of the portfolio list (they are not a seller's live book);
  revisit if product wants them included.
- **Portfolio page size** → the page requests `per_page=100` and renders every
  returned row, so a seller with a very large book would need the pagination
  control added (the API already pages). Tracked as follow-up, not a blocker.

## Migration Plan

Deploy API first (additive endpoints + one behavior change: `clients_count`
null for non-sellers, which the UI already renders as `—`). No DB migration.
Rollback: the UI tolerates 404 on the new endpoints (the portfolio page shows an
`ErrorState` with retry); the users list is unaffected.
