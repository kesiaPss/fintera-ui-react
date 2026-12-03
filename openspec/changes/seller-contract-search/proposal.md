# Seller workspace: search matches contract id and guid

## Why

The admin payments page finds a payment by contract identity because its search
is server-side (`search_term` on `GET /api/v1/payments` matches the contract
guid). The seller workspace cannot rely on the API: it loads the seller's
contracts once and filters client-side, and its field lists never include the
contract identity. Pasting a contract guid (`ab00d37c-…`) or the contract
number shown in the cobros rows (`#135`, the numeric `contract.id`) into the
seller search returns "No results".

The per-tab search fields today:

- Cobros: `applicant_name`, `project_name`, `lot_name`
- Documentos: `contract.id`, `applicant_name`, `project_name`, `lot_name`

So Cobros misses both the guid and the numeric id, and Documentos misses the
guid.

## What Changes

- The workspace search strips one leading `#` from the term on every tab, so
  `#56` searches `56` like the admin contracts page does.
- Cobros search matches `contract.guid` and `contract.id` (plus the existing
  client/project/lot fields).
- Documentos search matches `contract.guid` (it already matches the numeric
  `contract.id`).
- When the stripped term is all digits, it matches the contract id exactly
  in Cobros and Documentos: `5` returns only contract `#5` — lots like
  "Lote 005" and ids that merely contain the digits (`#156`) do not match.
  Terms with letters keep the substring search (guid, client, project, lot).
- The documentos tab lists all of the seller's contracts regardless of
  status, so pending and cancelled contracts are visible and searchable by
  number (they were previously invisible to the seller).
- The cobros search placeholder now names the contract:
  `seller.searchCollections` → "Buscar cliente, contrato, proyecto o lote".
- Documents and commissions placeholders already say "contrato"; they are
  unchanged.

## Capabilities

### Modified
- `collections`: the seller workspace search field matches contract id and
  guid on the cobros and documentos tabs, and the documentos tab lists every
  contract of the seller regardless of status.

## Impact

- Affected specs: `collections` (seller workspace search behavior; no API
  changes).
- Affected code:
  - `src/features/seller/pages/index.jsx` (two `matchesSearch` call sites)
  - `src/locales/es.json`, `src/locales/en.json` (`seller.searchCollections`)
- Tests: `src/features/seller/pages/index.test.jsx` gains cases for search by
  contract guid and by numeric contract id.
- Rollback: revert the two filter call sites and the locale keys; no data or
  API contract change.
- Backend follow-up (separate change, other repo): `search_term` on
  `GET /api/v1/payments` does not match the contract numeric id; that is why
  "135" still fails for the admin payments page. Tracked as
  `payments-search-contract-id` in the backend repo.
