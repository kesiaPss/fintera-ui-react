# Proposal: add-seller-clients-portfolio

## Why

The redesign (frames `06`, `06c`, `06e`, `06f` in `fintera-redesign.pen`)
establishes that clients belong to sellers only and that an admin must be able
to audit and move a seller's client portfolio. Today the users list shows a
client count for every role, the user detail drawer has no contract context, and
there is no way to see or reassign one seller's clients. Deactivating a seller
strands their clients with no path to a new owner.

## What Changes

- Users list: the CLIENTES column renders a count only for seller rows (as a
  link to that seller's clients); admin and client rows show `—`.
- New page `/users/:id/clients` (admin only): lists one seller's clients with a
  stacked CONTRATOS column (`#16 · Lote 011 · Mar de Plata`, `Sin contrato` +
  reserved lot, or `Sin lote`), a derived per-client state (Activo / Mora /
  Reserva / Prospecto), the creator and creation date, a header subtotal
  (`12 clientes · 9 contratos · 3 en reserva · 1 prospecto`), search, and links
  to the seller's contracts and to client reassignment.
- New reassignment sheet (`06f`): select a target seller, pick clients
  (default all), provide an optional reason, and reassign only the client
  portfolio — contracts, payments and commissions keep their original seller.
  Reassignments are audited per client.
- User detail drawer (`06c`): the profile summary includes the client's contract
  count; adds a CONTRATOS section (number, lot, status chip) and a CREADO POR
  section (creator name/role/date and a link to the creator's client list when
  the creator is a seller); removes the "Clientes" contact row for clients;
  action labels use "cliente" for client users.
- Backend contract (FinteraAPI): `clients_count` only for sellers on
  `GET /users`; new `GET /users/:id/clients` and
  `POST /users/:id/clients/reassign`; user detail exposes its creator;
  `GET /contracts` accepts a `seller_id` filter for admins.

## Capabilities

### New Capabilities

- `seller-client-portfolio`: a seller's client portfolio — listing it per seller
  with contract context and derived state, and reassigning clients between
  sellers with an audit trail.

### Modified Capabilities

- `users`: the client counter in the users list is a seller-only affordance
  linking to the portfolio page; the user detail drawer shows a client's
  contracts and creator.

## Impact

- **UI**: `src/features/users/` (list page, `RightSidebar`, new clients page and
  reassign sheet, `api.js`), `src/routes.jsx`, `src/locales/{en,es}.json`,
  tests next to each file.
- **API**: FinteraAPI users handler/service/repository (portfolio listing,
  seller-only count, creator fields), user-clients reassignment endpoint with
  audit logging, contracts list `seller_id` filter. No schema migration
  (`users.created_by` already exists).
- **Docs**: `documentation/design/implementation-map.md` (frame renumbering
  07 → 06 and refined 07e/07f copy).
