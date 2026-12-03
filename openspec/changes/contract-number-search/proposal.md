# Admin contracts: search matches the contract number

## Why

The contracts list shows `#<id>` as the contract number, but the search never
matches it. The page sends the term as `search_term`, and the backend search
matches only client name/email, lot name, project name and guid — not the
numeric `contracts.id`. So:

- Typing `#125` searches the literal `%#125%` and returns nothing.
- Typing `125` matches lots ("Lote 125"), projects or emails instead of
  contract `#125` — the list "filters something else".

The uuid detection on the page also misses when a guid is pasted with a
leading `#`.

## What Changes

- The page strips one leading `#` from the search term before deciding
  uuid-vs-`search_term`, so `#125` searches `125` and `#<guid>` still hits the
  exact `guid` filter.
- The backend adds `contracts.id::text` to the contract search (separate
  change `contract-search-number` in the backend repo); without it, `125`
  finds the contract only once that backend change merges.
- The search placeholder now names the contract number:
  `contracts.searchPlaceholder` → "Buscar por cliente, lote, proyecto o
  # de contrato".

## Capabilities

### Modified
- `contracts`: the contracts list search accepts the contract number as typed
  (`#125`), stripping the display `#` before filtering.

## Impact

- Affected specs: `contracts` (list search behavior).
- Affected code:
  - `src/features/contracts/pages/index.jsx` (term normalization)
  - `src/locales/es.json`, `src/locales/en.json` (`contracts.searchPlaceholder`)
- Tests: `src/features/contracts/pages/index.test.jsx` gains a normalization
  describe (`#125` → `search_term=125`; `#<guid>` → exact `guid`).
- Rollback: revert the normalization line and the locale keys; no API
  contract change.
- Backend follow-up: `contract-search-number` in the backend repo adds the
  numeric id to the search; this repo's change is necessary but not
  sufficient alone.
