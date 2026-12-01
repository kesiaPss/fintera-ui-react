# seller-client-portfolio Specification

## Purpose
Defines the client portfolio owned by a seller: how an admin inspects the
clients assigned to one seller (with their contract context and derived state)
and how that portfolio is reassigned to another seller without touching existing
contracts, payments or commissions.

## Requirements

### Requirement: Seller portfolio definition

The system SHALL treat a seller's client portfolio as the active and inactive
client users (role `user`) that the seller registered, identified by the
creator recorded at client creation. Only sellers SHALL own a portfolio; admin
and client users have none.

#### Scenario: Admin row has no portfolio

- **WHEN** an admin is shown in the users list
- **THEN** the clients cell renders `—` and no portfolio link

#### Scenario: Client row has no portfolio

- **WHEN** a client user is shown in the users list
- **THEN** the clients cell renders `—` and no portfolio link

### Requirement: Portfolio list with contract context

The system SHALL provide an admin-only portfolio page for one seller listing
that seller's clients, each row showing the client identity, one line per
contract (`#<number> · <lot> · <project>`), and, for clients without a contract,
`Sin contrato` plus their reserved lot or `Sin lote`. Each row SHALL show the
user that registered the client and the registration date.

#### Scenario: Client with several contracts

- **WHEN** a client in the portfolio holds two contracts
- **THEN** the CONTRATOS cell stacks two lines, one per contract, oldest first

#### Scenario: Client in reservation

- **WHEN** a client has a reserved lot but no contract
- **THEN** the cell shows `Sin contrato` and the reserved lot with its project

#### Scenario: Prospect without lot

- **WHEN** a client has neither contract nor reserved lot
- **THEN** the cell shows `Sin contrato` and `Sin lote`

#### Scenario: No results from search

- **WHEN** the admin searches a term that matches no client
- **THEN** the list shows the no-results state with a clear-search action, not an
  empty-portfolio message

### Requirement: Derived client state

The system SHALL derive one state per portfolio client: `Activo` when the client
holds an approved contract in good standing, `Mora` when an approved contract
has an overdue installment, `Reserva` when the client has a reserved lot without
an approved contract, and `Prospecto` when the client has neither. The page
header SHALL display a subtotal consistent with the visible rows: total clients,
total contracts, clients in reservation and prospects.

#### Scenario: Overdue contract renders Mora

- **WHEN** a client's approved contract has at least one overdue installment
- **THEN** the client's state chip is `Mora`, overriding `Activo`

#### Scenario: Subtotal matches rows

- **WHEN** the portfolio page renders
- **THEN** the header subtotal counts every client and contract shown in the
  list

### Requirement: Reassigning clients between sellers

The system SHALL let an admin reassign selected clients of a seller to another
active seller. Reassignment MUST change only the client's owning seller;
existing contracts, payments and commissions keep their original seller. The
sheet SHALL default to all clients selected, show one summary line per client
(`#16, #12 · 2 contratos`, `#12 · Lote 012`, `Sin contrato · Lote 021`, or
`Sin contrato · sin lote`), require a target seller, and name the selected count
in the submit action. An optional reason MUST be accepted. Reassigning no
clients, reassigning to an inactive seller, or reassigning clients no longer
owned by the source seller MUST be rejected.

#### Scenario: Reassign a subset

- **WHEN** the admin selects 11 of 12 clients and confirms
- **THEN** those 11 clients are owned by the target seller and the 12th remains
  with the original seller

#### Scenario: Portfolio moves, contracts stay

- **WHEN** a client with contracts moves to another seller
- **THEN** those contracts keep their original seller and commission attribution

#### Scenario: Target must be active

- **WHEN** the chosen target seller is not active
- **THEN** the reassignment is rejected and the portfolio is unchanged

### Requirement: Reassignments are auditable

The system SHALL record one audit entry per reassigned client capturing the
acting admin, the previous and new owning seller, and the optional reason.

#### Scenario: Audit trail after reassignment

- **WHEN** an admin reassigns clients with a reason
- **THEN** the audit log shows one entry per client naming both sellers and the
  reason
