# Tasks: add-seller-clients-portfolio

## 1. API — FinteraAPI (Go)

- [x] 1.1 `internal/handlers/user_handler.go`: restrict `clients_count` to seller
      rows (only collect ids where `IsSeller()`), keep `null` otherwise. Add
      creator fields (`creator_id`, `creator_name`, `creator_role`) to the user
      detail payload (`Show`) and the response assembly.
- [x] 1.2 `internal/repository/user_repository.go`: `ListClientsByCreator`
      (search over name/email/lot/project), `FindClientsOwnedBy`,
      `ReassignClients`, `CountAllClientsByCreator`.
- [x] 1.3 Portfolio composition: `internal/services/seller_client_service.go`
      (`SellerClients`: contract lines, reserved lot, derived `state`, `summary`),
      with `PortfolioContractsByApplicants` and `ClientIDsWithOverdueInstallments`
      in `internal/repository/contract_repository.go`.
- [x] 1.4 Handler + route `GET /users/:user_id/clients` (admin only) in
      `cmd/api/main.go`; swagger annotations.
- [x] 1.5 `POST /users/:user_id/clients/reassign` (admin only): validation,
      owner-guarded `created_by` update, one `AuditService.Log` per client
      (`REASSIGN`, `User`, reason), response `{reassigned, remaining}`.
- [x] 1.6 `GET /sellers`: add `clients_count` per seller
      (`CountClientsByCreator` in `internal/repository/seller_repository.go`).
- [x] 1.7 `GET /contracts`: `seller_id` query filter for admins
      (`ContractQuery.SellerID`).
- [x] 1.8 `POST /users`: optional `seller_id` (admin only) so a client registered
      from the portfolio page joins that seller's book.
- [x] 1.9 Go tests: seller-only count, creator fields, portfolio endpoint,
      reassign happy/subset/inactive target/already-moved/no-selection, portfolio
      states + subtotal + pagination, repository SQL for the new queries, seller
      picker count, admin seller scope on contracts.

## 2. UI — FinteraUI (React)

- [x] 2.1 `src/features/users/api.js`: `getContracts`, `getClients`,
      `reassignClients`.
- [x] 2.2 Users list (`src/features/users/pages/index.jsx`): CLIENTES cell = link
      for sellers (desktop + `mobileCard`), `—` for others; header subtitle per
      frame 06.
- [x] 2.3 Detail drawer (`src/features/users/components/RightSidebar.jsx`):
      summary line with contract count, CONTRATOS section, CREADO POR section,
      drop client-count row, role-aware action labels.
- [x] 2.4 New page `src/features/users/pages/clients/index.jsx` + route
      `/users/:id/clients` (`AdminRoute`, lazy in `src/routes.jsx`): header
      subtotal, back link, Nuevo cliente, search + seller chip, Table (stacked
      contract lines, Sin contrato/Sin lote, state chips, creator + date), footer
      with totals, "Ver contratos del vendedor →", assignment note, open reassign
      sheet; loading/empty/no-results/error states.
      Shared formatting in `pages/clients/portfolioFormat.js`.
- [x] 2.5 New sheet `src/features/users/components/ReassignClientsSheet.jsx`:
      origin card, target seller select (from `GET /sellers`), checklist with
      per-client summary lines, default all selected, notice, optional reason,
      submit naming the count, partial-move warning, success toast + refresh.
- [x] 2.6 Locales: keys in `src/locales/en.json` + `src/locales/es.json`
      (`users.*` and the new `users.clients.*` subtree).
- [x] 2.7 UI tests: list link (`Users.perf.test.jsx`), drawer sections
      (`RightSidebar.test.jsx`), portfolio page
      (`pages/clients/index.test.jsx`), sheet
      (`ReassignClientsSheet.test.jsx`).

## 3. Verification and docs

- [x] 3.1 `npm run lint` clean (0 errors).
- [x] 3.2 `npm run test:run` green (126 files, 679 tests).
- [x] 3.3 `npm run build` green.
- [x] 3.4 FinteraAPI: `go build ./...`, `go vet ./...` and `go test ./...` green;
      swagger regenerated (`make swagger`).
- [x] 3.5 `documentation/design/implementation-map.md`: 07 → 06 renumbering,
      refined 06e/06f copy, updated Users API row.
