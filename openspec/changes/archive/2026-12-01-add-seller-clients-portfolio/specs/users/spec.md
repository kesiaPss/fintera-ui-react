## ADDED Requirements

### Requirement: Client counter is a seller-only affordance

The system SHALL show the client count in the users list only for seller rows,
rendered as a link to that seller's client portfolio. Admin and client rows
SHALL render `—` with no link. The page subtitle SHALL summarize users, sellers
and clients.

#### Scenario: Seller row links to its portfolio

- **WHEN** an admin views a seller row with clients
- **THEN** the clients cell shows the count as a link
- **AND** activating it opens that seller's portfolio page

#### Scenario: Admin row shows no count

- **WHEN** an admin views an admin row
- **THEN** the clients cell shows `—` and is not a link

### Requirement: User detail shows contracts and creator

The system SHALL show, in the user detail drawer of a client, the client's
contract count in the profile summary and a contracts section listing contract
number, lot and status with a link to each contract. When the client was
registered by a seller, the drawer SHALL show a `Creado por` section with the
creator's name, role and date and a link to the creator's client portfolio. The
drawer SHALL NOT show a client-count row for client users. Action labels SHALL
use the word for the viewed user's role (for example `Editar cliente`).

#### Scenario: Client with contracts

- **WHEN** an admin opens the detail of a client with two contracts
- **THEN** the summary reports two contracts
- **AND** the contracts section lists both with number, lot and status

#### Scenario: Registered by a seller

- **WHEN** the client was registered by a seller
- **THEN** the drawer shows that creator with a link to the creator's portfolio

#### Scenario: Self-registered client

- **WHEN** the client was not registered by a seller
- **THEN** the drawer omits the creator section and its portfolio link
