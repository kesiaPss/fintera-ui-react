# Tasks: refine-client-portfolio-filters

## 1. API — FinteraAPI

- [x] 1.1 `internal/repository/user_repository.go`: creator predicate is optional
      in `ListClientsByCreator` (creator 0 = every seller).
- [x] 1.2 `internal/services/seller_client_service.go`: `sellerID = 0` skips the
      seller lookup, names no seller, and trims stored names for display.
- [x] 1.3 `internal/handlers/user_handler.go` + `cmd/api/main.go`:
      `GET /users/clients` (admin), `seller` block only when a seller is in
      context; `route_conflict_test.go` guards the static/param sibling.
- [x] 1.4 `GET /contracts/stats`: `seller_id` for admins threaded through
      `ContractService.GetStats` and `contractRepository.GetStats` (status counts,
      active, pending balance and overdue scoped; reservations global; ignored for
      non-admins).
- [x] 1.5 Tests: all-clients listing and handler payload, `?seller_id=` filtering,
      invalid seller id, stats scoping SQL, trimmed names.
- [x] 1.6 `make swagger` regenerated.

## 2. UI — FinteraUI

- [x] 2.1 `src/index.css`: `--color-brand-faint` and
      `--color-brand-faint-border` tokens (light + provisional dark).
- [x] 2.2 Portfolio note: green notice with brand icon, trimmed seller name and a
      single arrow; removed the duplicated `faArrowRight` on
      "Ver contratos del vendedor".
- [x] 2.3 Extracted `pages/clients/ClientsPortfolioView.jsx` (seller / all modes)
      and `components/SellerFilterChip.jsx`; `portfolioFormat.js` unchanged.
- [x] 2.4 Routes: `/users/clients` (`all.jsx`) and `/users/:id/clients`
      (`index.jsx`), both `AdminRoute`; the chip's `x` leaves the book preserving
      `search_term`, the all view offers a `Vendedor` select and honors
      `?seller_id=`, and `Limpiar filtro` only appears with an active search.
- [x] 2.5 `src/features/users/api.js`: `listClients({ sellerId, … })` targets
      `/users/clients` when no seller is in context.
- [x] 2.6 Create flow: from the all view the form requires a seller (select +
      validation) and returns to that portfolio; from a seller page the seller
      stays implicit.
- [x] 2.7 `src/features/contracts/pages/index.jsx`: `seller_id` in
      `useSearchParams` (deep link, back/forward), `Vendedor` select inside
      `Filtros` for admins, removable chip visible when the panel is closed, and
      `contractsApi.getStats({ seller_id })` so the KPIs follow the filter.
- [x] 2.8 Locales (`en.json`, `es.json`): `users.clients.*` and the new
      `contracts.filters.*` subtree.
- [x] 2.9 Tests: seller view (11, incl. green note, single arrow, chip removal),
      all view (6, incl. deep link and chip round-trip), create ownership (4),
      contracts seller filter (4).

## 3. Verification and docs

- [x] 3.1 `npm run verify`: lint 0 errors, 731 tests, build OK.
- [x] 3.2 FinteraAPI: `go build`, `go vet`, `go test ./...`, `golangci-lint`
      0 issues, `gofmt` clean.
- [x] 3.3 `documentation/design/implementation-map.md`: positive notice, removable
      chip and `/users/clients`, contracts advanced seller filter.
- [x] 3.4 FinteraAPI docs: `docs/architecture/api-and-auth.md` route table and
      `docs/architecture/domain-flows.md` portfolio/stats scoping.
