# Design: seller-contract-search

## Context

The seller workspace (`SellerWorkspace`) keeps all the seller's contracts in
memory and filters the rows per tab with `matchesSearch(term, values)`, a
case-insensitive `String(value).includes(term)` helper. The values passed per
tab decide what is searchable, and none of the cobros values is the contract
identity.

## Goals / Non-Goals

- Goal: typing a contract guid or the numeric contract id in the workspace
  search surfaces the matching row on Cobros and Documentos.
- Non-Goal: server-side search changes (backend repo handles the admin
  payments `search_term`).
- Non-Goal: searching contract ids on the Clientes tab (each client row
  aggregates several contracts; out of scope per decision with the user).

## Decisions

1. **Extend the value lists, not a new filter path.** Add
   `contract.guid` and `contract.id` to the Cobros `matchesSearch` values, and
   `contract.guid` to Documentos. `matchesSearch` already lowercases and does
   substring matching, so partial guids and full guids both match and no new
   helper is needed.
2. **Placeholder copy.** Update only `seller.searchCollections` (es/en) to
   mention "contrato". `seller.searchDocuments` already says "contrato" and now
   becomes true once the guid is searchable; `seller.searchClients` is
   untouched because client rows have no contract identity.
3. **Numeric ids render with a `#` prefix but store as numbers.** The search
   strips one leading `#` from the term (mirroring the admin contracts page).
   An all-digits term then matches the contract id exactly, so "5" targets
   contract `#5` instead of "Lote 005" or `#156` — the user searches a lot by
   typing its name ("lote 005"). Terms with letters keep the substring
   search, which is what makes partial guids and names work.
4. **Pending and cancelled contracts belong to the documentos tab.** Cobros
   stays a queue of active contracts with balance (collecting from a
   cancelled contract makes no sense), so the only list that can hold every
   contract is documentos. Dropping its status filter makes the tab the
   seller's complete book: every contract is visible and searchable by
   number. The tab copy ("registered contracts", "all statuses") follows.

## Risks / Trade-offs

- A short numeric term (e.g. `1`) matches many rows; that is inherent to
  substring search and identical to how `contract.id` already behaves on the
  Documentos tab.
- No pagination concern: the workspace filters the full in-memory list before
  slicing to the page.
