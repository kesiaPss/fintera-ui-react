## ADDED Requirements

### Requirement: Configured financing limits

The system SHALL read the financing limits from the deployment-wide settings:
`down_payment_min_percent`, `down_payment_max_percent`, `reservation_min_percent`,
`payment_term_min` and `payment_term_max`. When the API has not answered or a
value is missing, the system SHALL use the reference defaults 20, 80, 50, 3 and
24 respectively, and SHALL stay usable.

#### Scenario: Defaults apply before the settings arrive

- **WHEN** the reservation wizard opens while the settings request is still
  pending
- **THEN** the prima, reservation and term limits come from the reference
  defaults and the form remains usable

#### Scenario: Configured values apply everywhere

- **WHEN** an admin saves a prima minimum of 25% in the settings
- **THEN** the reservation wizard, its validation messages and the payment
  schedule previews all use 25% without a new deployment

### Requirement: Reservation minimum is a share of the prima

The minimum reservation SHALL be `reservation_min_percent` of the contract's
prima. The system SHALL NOT apply the legacy absolute `reservation_min_amount`
as an additional floor for contracts that have a prima.

#### Scenario: Small prima accepts a small reservation

- **WHEN** a direct-financing reservation has a prima of 8,000 and the minimum
  is 50%
- **THEN** a reservation of 4,000 is accepted even though it is below the
  legacy absolute minimum

#### Scenario: Reservation below the share is blocked

- **WHEN** the entered reservation is less than `reservation_min_percent` of the
  prima
- **THEN** the form blocks the step and states the minimum amount and percentage

### Requirement: Prima and term ranges come from settings

The reservation form SHALL restrict the prima to
[`down_payment_min_percent`, `down_payment_max_percent`] of the lot price and the
payment term to [`payment_term_min`, `payment_term_max`] months, clamping inputs
on blur and validating on submit.

#### Scenario: Prima outside the range is corrected

- **WHEN** a seller enters a prima above `down_payment_max_percent` of the price
- **THEN** the field clamps to the configured maximum and the summary recomputes

#### Scenario: Term outside the range is rejected

- **WHEN** the payment term is below `payment_term_min` or above
  `payment_term_max`
- **THEN** the form blocks the step and states the allowed range
