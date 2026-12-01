## MODIFIED Requirements

### Requirement: Portfolio list with contract context

The system SHALL provide an admin-only portfolio list of clients, each row
showing the client identity, one line per contract (`#<number> · <lot> ·
<project>`), and, for clients without a contract, `Sin contrato` plus their
reserved lot or `Sin lote`. Each row SHALL show the user that registered the
client and the registration date. The list SHALL be available for a single
seller and, when no seller is selected, for all sellers; in the unfiltered view
the registration column is what identifies the owner of each client.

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

#### Scenario: Portfolio of all sellers

- **WHEN** an admin opens the client list without a selected seller
- **THEN** clients of every seller are listed with their contract context
- **AND** the subtotal counts that whole set

## ADDED Requirements

### Requirement: Seller filter is removable

The client list SHALL present the selected seller as a filter chip with a
control that removes the filter. Removing it SHALL show all clients, and the
admin SHALL be able to pick another seller from the same view. The chip and the
deactivation guidance SHALL show the seller's stored name without surrounding
whitespace.

#### Scenario: Clearing the filter shows every client

- **WHEN** the admin activates the filter's remove control on a seller's page
- **THEN** the list shows clients of all sellers

#### Scenario: Choosing a seller filters the list

- **WHEN** the admin selects a seller in the unfiltered list
- **THEN** the chip shows that seller and the list is limited to their clients
- **AND** removing the filter returns to the unfiltered list

#### Scenario: Name is displayed as stored

- **WHEN** a seller's stored name carries leading or trailing whitespace
- **THEN** the chip and the note render the trimmed name

### Requirement: Deactivation guidance is a positive notice

The system SHALL show the deactivation guidance as a positive notice that names
the seller and the size of their portfolio, with a single reassignment action.
The action label SHALL end in exactly one arrow.

#### Scenario: Notice states the portfolio size

- **WHEN** a seller with three clients is displayed
- **THEN** the notice names the seller and reports three clients

#### Scenario: Links carry one arrow

- **WHEN** the notice or the contracts link renders
- **THEN** the label ends in one arrow and no separate arrow glyph is added

### Requirement: Registering a client assigns a seller

When an admin registers a client from the client list without a seller in
context, the system SHALL require the seller that will own the client. When a
seller is in context, the new client SHALL join that seller's portfolio without
further prompts.

#### Scenario: Creating from the unfiltered list

- **WHEN** the admin opens the client form from the all-clients list
- **THEN** a seller must be chosen and the client is registered to that seller

#### Scenario: Creating from a seller's portfolio

- **WHEN** the admin opens the client form from one seller's portfolio
- **THEN** the client is registered to that seller and appears in their list
