# Proposal: paginate-client-portfolio

## Why

The admin client portfolio (`/users/clients` and `/users/:id/clients`) asks the
API for 100 clients and renders every row in one table, with a plain
"Showing X of Y clients" footer and no way to reach the remaining pages. Books
larger than that are silently truncated, and the page violates the admin list
rule (20 rows per page, pagination controls, request only the visible page).

The API already supports the fix: `GET /users/clients` accepts `page` and
`per_page` (default 20, maximum 200) and returns `pagination.total` and
`pagination.total_pages`.

## What Changes

- The client portfolio requests one page of 20 clients and renders the shared
  `Pagination` control with the current range and the total, replacing the
  custom footer text.
- Search and seller filter changes return the list to page 1. The header
  subtotal stays computed over the whole filtered portfolio, not the page.
- Reassignment still operates on the seller's whole book: opening the sheet
  loads every matching client on demand by walking the API pages (200 per
  request), so "select all" is not limited to the visible page.
- No API change.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `seller-client-portfolio`: the portfolio list is paginated server-side at 20
  rows per page, and the reassignment flow loads the whole portfolio instead of
  the visible page.

## Impact

- **UI** (`FinteraUI`): `src/features/users/pages/clients/ClientsPortfolioView.jsx`,
  `portfolioFormat.js`, `en.json`/`es.json`, and the page tests.
- **API** (`FinteraAPI`): none; the endpoint already paginates.
- **Docs**: `documentation/design/implementation-map.md` and the 20-row rule note
  in `documentation/features/generic-list.md`.
