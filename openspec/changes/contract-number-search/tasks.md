# Tasks: contract-number-search

## 1. Search normalization

- [x] 1.1 `src/features/contracts/pages/index.jsx` — strip one leading `#`
      from the search term before the uuid check and before sending
      `search_term`.

## 2. Locale copy

- [x] 2.1 `src/locales/es.json` — `contracts.searchPlaceholder`:
      "Buscar por cliente, lote, proyecto o # de contrato".
- [x] 2.2 `src/locales/en.json` — `contracts.searchPlaceholder`:
      "Search by client, lot, project or contract #".

## 3. Tests

- [x] 3.1 `src/features/contracts/pages/index.test.jsx` — searching `#125`
      sends `search_term: "125"`.
- [x] 3.2 `src/features/contracts/pages/index.test.jsx` — searching
      `#<guid>` sends the exact `guid` filter.

## 4. Verification

- [x] 4.1 `npx openspec validate --changes` passes for this change.
- [x] 4.2 `npm run verify` (lint + test:run + build) passes.
