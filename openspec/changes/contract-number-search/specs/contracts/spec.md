# contract-number-search Delta Specs

## MODIFIED Requirements

### Requirement: Contract list and statistics

The contracts page SHALL display contracts with search, status and date
filters, pagination, and summary counts by status. Counts SHALL reconcile
(total equals the sum of status counts), and the contract number SHALL be the
primary identifier with the lot as context. The search field SHALL accept the
contract number as typed with its display prefix: a leading `#` SHALL be
stripped before the term is sent, and a full guid pasted with a leading `#`
SHALL still use the exact guid filter.

#### Scenario: Filter by status

- **WHEN** the user selects a contract status
- **THEN** the list shows only contracts with that status

#### Scenario: Counts reconcile

- **WHEN** the contracts page loads
- **THEN** the total count equals the sum of the status counts

#### Scenario: Search by contract number with the # prefix

- **WHEN** the user types `#125` in the search field
- **THEN** the request searches `125` (without the `#`) so the backend can
  match contract `#125` by its numeric id

#### Scenario: Search by a guid pasted with the # prefix

- **WHEN** the user pastes `#<guid>` where `<guid>` is a full contract guid
- **THEN** the request uses the exact `guid` filter with the guid alone
