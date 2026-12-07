## ADDED Requirements

### Requirement: Bank payment window setting
The finance settings SHALL expose `bank_payment_due_months`: the provisional
window, in months, used for a bank contract's "Pago total" when the bank has
not confirmed a disbursement date. The admin SHALL enter a value between 1 and
100 months (default 4), the value SHALL be persisted with the section's
partial save, and the API SHALL reject values outside 1–100. The cash window
SHALL sit next to it as a single numeric months field.

#### Scenario: Choose the bank window
- **WHEN** an admin saves the finance section with a bank window of 6 months
- **THEN** the setting is persisted and shown on reload

#### Scenario: Invalid bank window
- **WHEN** an admin submits a bank window outside 1–100 months
- **THEN** saving is blocked with inline feedback

### Requirement: Bank wizard shows the estimated balance date
The reservation wizard's bank block SHALL show that the "Pago total" is
estimated with the configured bank window and that the date is adjusted when
the bank confirms it.

#### Scenario: Bank block estimate
- **WHEN** a seller selects bank financing with a 90-day window configured
- **THEN** the plan section notes the estimated balance window and that the
  bank confirms the final date

## MODIFIED Requirements

### Requirement: Support and reservations settings

The General page SHALL let an admin configure the support WhatsApp number,
support email, reservation hold duration, reservation payment due days, down
payment due days, and down payment due days when a reservation exists. The
reserve is derived from the configured percentages, so the General page SHALL
NOT offer a minimum reservation amount.

#### Scenario: Load support and reservation values

- **WHEN** an admin opens the General page
- **THEN** the current support contact, hold duration and due windows are shown

#### Scenario: Save support and reservation values

- **WHEN** an admin saves valid support and reservation values
- **THEN** the settings are persisted and a success message confirms the update

#### Scenario: Invalid reservation values

- **WHEN** a due window is outside 1–365 days, or the down-payment window is
  shorter than the reservation window
- **THEN** saving is blocked with inline feedback
