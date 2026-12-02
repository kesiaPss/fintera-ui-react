## ADDED Requirements

### Requirement: Reservation without assignable seller is explained

The back-office reserve wizard SHALL show a dedicated message when the API
rejects the reservation because no active sellers exist, and SHALL NOT offer
automatic assignment when the seller list is empty.

#### Scenario: Submission rejected for lack of sellers

- **WHEN** the API responds with `NO_ACTIVE_SELLERS` to the reservation
  creation
- **THEN** the wizard shows a dedicated message explaining that there are no
  active sellers
- **AND** the raw backend error string is not displayed

#### Scenario: Seller list is empty

- **WHEN** the seller list loads successfully and contains no sellers
- **THEN** the automatic-assignment option is disabled with an explanatory
  note
- **AND** the wizard cannot be submitted with automatic assignment

#### Scenario: Seller list fails to load

- **WHEN** the seller list request fails
- **THEN** the wizard keeps the current behavior and the submission surfaces
  the dedicated message if the API rejects it
