# Tasks: seller-contract-search

## 1. Workspace filters

- [x] 1.1 `src/features/seller/pages/index.jsx` — cobros `matchesSearch` values
      include `contract.guid` and `contract.id`.
- [x] 1.2 `src/features/seller/pages/index.jsx` — documentos `matchesSearch`
      values include `contract.guid` (alongside the existing `contract.id`).
- [x] 1.3 `src/features/seller/pages/index.jsx` — strip one leading `#` from
      the workspace search term.
- [x] 1.4 `src/features/seller/pages/index.jsx` — numeric terms match the
      contract id exactly in cobros and documentos (`#5`/`5` finds only
      contract #5, never "Lote 005" or #156).
- [x] 1.5 `src/features/seller/pages/index.jsx` — documentos lists all the
      seller's contracts regardless of status.

## 2. Locale copy

- [x] 2.1 `src/locales/es.json` — `seller.searchCollections`:
      "Buscar cliente, contrato, proyecto o lote".
- [x] 2.2 `src/locales/en.json` — `seller.searchCollections`:
      "Search client, contract, project or lot".
- [x] 2.3 `src/locales/es.json` / `en.json` — documentos copy: subtitle
      "contratos registrados" / "registered contracts", KPI "Contratos
      registrados / todos los estados", and an empty state without the
      active-or-in-review wording.

## 3. Tests

- [x] 3.1 `src/features/seller/pages/index.test.jsx` — cobros: searching the
      contract guid shows only that contract's row.
- [x] 3.2 `src/features/seller/pages/index.test.jsx` — cobros: searching the
      numeric contract id (`16`) shows the matching row.
- [x] 3.3 `src/features/seller/pages/index.test.jsx` — documentos: searching
      the contract guid shows the matching row.
- [x] 3.4 `src/features/seller/pages/index.test.jsx` — cobros: searching
      `#16` finds the contract; documentos: searching `#18` finds the
      contract.
- [x] 3.5 `src/features/seller/pages/index.test.jsx` — cobros: with contracts
      `#16` and `#116` in the data, searching `16` lists only `#16`.
- [x] 3.6 `src/features/seller/pages/index.test.jsx` — documentos: pending
      and cancelled contracts are listed and found by number.
- [x] 3.7 `src/features/seller/pages/index.test.jsx` — cobros: searching `5`
      does not match a contract whose lot is "Lote 005".

## 4. Verification

- [x] 4.1 `npx openspec validate --changes` passes.
- [x] 4.2 `npm run verify` (lint + test:run + build) passes.
