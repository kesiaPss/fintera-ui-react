## Context

See proposal.md — Why.

`GET /users/clients` and `GET /users/:id/clients` already accept `page` and
`per_page` and return `pagination: { page, per_page, total, total_pages }`. The
service computes the header `summary` over every matching client and slices the
rows afterwards, so pagination does not change the subtotal.

The page, however, still sent `page: 1, per_page: 100` and rendered all rows.

## Goals / Non-Goals

**Goals:**
- Show at most 20 clients per page with range and total from the server.
- Keep the header subtotal over the whole filtered portfolio.
- Preserve "select all" in the reassignment sheet.

**Non-Goals:**
- Changing the API contract or the portfolio composition.
- Moving reassignment to a bulk "all clients" payload.

## Decisions

**1. Server pagination at 20 rows.**
The table requests the page it renders and uses `readPagination` to normalize
`total_pages` and legacy fallbacks. Search and seller changes reset to page 1.

**2. Reassignment fetches the whole book on demand.**
The sheet needs every client to default the checklist to all selected. Opening it
walks the API in 200-row pages (the server maximum) until `total` is collected,
then opens the sheet. This keeps the table request small while preserving the
existing reassignment semantics. The walk is bounded by the reported
`total_pages`/`total` and stops on an empty page.

**3. The header summary is not paginated.**
The API already reports `summary` over every matching client; the UI keeps using
it, so page changes do not change the subtitle.
