# Proposal: refine-client-portfolio-filters

## Why

The first seller-portfolio PR shipped the page and the reassignment flow, but
reviewing it against the design and the running app exposed four gaps: the
deactivation note is neutral gray instead of the positive green the frame
defines, the "Ver contratos del vendedor" link renders two arrows, the
`Vendedor: …` chip is a label rather than a removable filter (so an admin cannot
browse clients across sellers), and the contracts list ignores its own
`seller_id` parameter — the deep link from the portfolio page lands unfiltered
and the KPI strip keeps showing global numbers.

## What Changes

- Portfolio note adopts the design's positive styling (light green surface,
  brand icon and link) with a single trailing arrow.
- The `Vendedor: …` chip becomes a **removable filter** with an `x`. Clearing it
  opens a new admin view of **all clients**, so an admin can browse the whole
  book instead of one seller's.
- New `GET /users/clients` returning the same portfolio rows with an optional
  `seller_id`; the client portfolio view is shared by both routes.
- The contracts list gains an advanced **seller filter** for admins that is
  reflected in the URL (`/contracts?seller_id=`), and `GET /contracts/stats`
  accepts the same filter so the KPI strip and subtitle match the table.
- Registering a client from the all-clients view requires choosing its seller,
  so no client ends up outside a portfolio; seller names are trimmed before
  display.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `seller-client-portfolio`: the portfolio list is available for one seller or
  for all sellers, the seller filter is a removable control, and the
  deactivation note is presented as a positive notice.
- `contracts`: the list supports an admin seller filter that is shareable
  through the URL, and the summary counts honor that filter.

## Impact

- **API** (`FinteraAPI`): new `GET /users/clients`, optional creator filter in
  the portfolio composition, `seller_id` on `GET /contracts/stats`. No
  migration.
- **UI** (`FinteraUI`): `src/features/users/pages/clients/*` (shared view, all
  mode, removable chip), `src/routes.jsx`, `src/features/contracts/pages/index.jsx`
  (filter + URL sync), `src/index.css` (new green token), `src/features/users/api.js`,
  locales, tests.
- **Docs**: `documentation/design/implementation-map.md` (06e filter behavior and
  contracts filter), `docs/architecture/api-and-auth.md` in the API repo.
