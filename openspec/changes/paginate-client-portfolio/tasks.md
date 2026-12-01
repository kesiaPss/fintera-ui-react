## 1. Frontend — paginated portfolio

- [x] 1.1 `normalizeClientsResponse` keeps `total` and derives `totalPages` from
      the response `pagination` (falling back to the summary when an older
      deployment omits it); verify with the page tests.
- [x] 1.2 `ClientsPortfolioView` requests `page` and `per_page: 20` with the
      current search and seller scope; verify the request arguments in tests.
- [x] 1.3 Render the shared `Pagination` control with the range and total,
      replacing `users.clients.showing`; verify the next-page test.
- [x] 1.4 Reset to page 1 when the search or seller filter changes, and clamp a
      stale page after a reassignment; verify with tests.
- [x] 1.5 Keep the header subtotal over the whole filtered portfolio, not the
      visible page; verify by asserting the summary with one page of rows.
- [x] 1.6 Reassignment loads the seller's whole matching portfolio on demand by
      paging `per_page: 200` until `total` is reached, then opens the sheet;
      verify with the full-portfolio test.
- [x] 1.7 Remove the unused `users.clients.showing` string from `en.json` and
      `es.json`; reuse `common.loading` while the full portfolio loads.

## 2. Verification and docs

- [x] 2.1 Add and update tests in
      `src/features/users/pages/clients/index.test.jsx` and `all.test.jsx` for
      pagination, filter resets and full-book reassignment.
- [x] 2.2 Update `documentation/design/implementation-map.md` and
      `documentation/features/generic-list.md`.
- [x] 2.3 Run `npm run verify` (lint, tests, build) in FinteraUI.
- [x] 2.4 Run `openspec validate paginate-client-portfolio`.
