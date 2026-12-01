## MODIFIED Requirements

### Requirement: Contract list and statistics

The contracts page SHALL display contracts with search, status, date and — for
admins — seller filters, pagination, and summary counts. Counts SHALL reconcile
with the active filters (total equals the sum of status counts), and the
contract number SHALL be the primary identifier with the lot as context. The
selected seller SHALL be carried in the page URL so the filter is shareable and
can arrive as a deep link.

#### Scenario: Filter by status

- **WHEN** the user selects a contract status
- **THEN** the list shows only contracts with that status

#### Scenario: Counts reconcile

- **WHEN** the contracts page loads
- **THEN** the total count equals the sum of the status counts

#### Scenario: Filter by seller

- **WHEN** an admin selects a seller in the advanced filters
- **THEN** the list shows only that seller's contracts
- **AND** the summary counts and subtitle report the same seller's totals
- **AND** the URL carries the selected seller

#### Scenario: Arriving with a seller deep link

- **WHEN** an admin opens the contracts page with a seller already in the query
- **THEN** the list and the summary start filtered by that seller
- **AND** an active filter chip offers to clear it

#### Scenario: Sellers cannot widen the scope

- **WHEN** a seller sends a seller filter for another seller
- **THEN** the response stays limited to the caller's own contracts
