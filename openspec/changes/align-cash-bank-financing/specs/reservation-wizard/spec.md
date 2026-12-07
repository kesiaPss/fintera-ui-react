## ADDED Requirements

### Requirement: Modality-specific financing step
The reservation wizard's financing step SHALL request different amounts per
financing modality: direct keeps its reserve, term and prima sliders; cash
SHALL request an adjustable reserve (no prima) and the payment date; bank
SHALL request an adjustable reserve and prima (no payment date, because the
bank sets it). Every amount SHALL stay inside the bounds derived from the
deployment settings.

#### Scenario: Cash modality
- **WHEN** the seller selects cash for a 300,000 lot with prima 30% and
  reserve 50%
- **THEN** the reserve control starts at 45,000, accepts values up to 90,000,
  no prima field is shown and the payment date is required

#### Scenario: Bank modality
- **WHEN** the seller selects bank for the same lot
- **THEN** the reserve and prima sliders appear with the direct bounds, no
  payment date is requested and the remaining balance is shown as a single
  payment

#### Scenario: Direct modality unchanged
- **WHEN** the seller selects direct
- **THEN** the reserve, term and prima sliders behave exactly as before

### Requirement: Payment plan per modality
The financing step SHALL show the payment plan for every modality: direct as
today; cash as reservation + single balance payment due on the chosen date;
bank as reservation + prima balance + single balance payment with the date
noted as coordinated with the bank.

#### Scenario: Bank plan breakdown
- **WHEN** the seller previews a bank plan of 300,000 with a 90,000 prima and
  a 45,000 reserve
- **THEN** the plan lists 45,000, 45,000 (prima balance) and 210,000

#### Scenario: Cash plan breakdown
- **WHEN** the seller previews a cash plan with a 45,000 reserve
- **THEN** the plan lists 45,000 and 255,000

### Requirement: Validation matches the deployment policy
The wizard SHALL block continuing when an amount violates the derived bounds:
the reserve below the policy share of the prima or above the prima, the prima
outside its configured price window, or a missing payment date for cash.

#### Scenario: Reserve below the derived minimum
- **WHEN** the seller enters a reserve below the policy minimum for the
  current prima
- **THEN** the reserve field is marked invalid with the minimum and the
  percentage, and the step cannot continue

### Requirement: Payload matches the modality
The wizard SHALL submit `down_payment` for direct and bank contracts and `0`
for cash, and `max_payment_date` only when the modality collects one.

#### Scenario: Bank submission
- **WHEN** a bank reservation is created
- **THEN** the payload carries the chosen `down_payment` and no payment date

#### Scenario: Cash submission
- **WHEN** a cash reservation is created
- **THEN** the payload carries `down_payment = 0` and the chosen payment date

### Requirement: Seller and admin share the flow
The wizard SHALL behave identically for sellers and admins: a seller's
reservation is self-assigned and every modality requests the same amounts.

#### Scenario: Seller creates a bank reservation
- **WHEN** a seller creates a bank reservation for their client
- **THEN** the financing step requests the same reserve and prima as the
  admin flow and the reservation is assigned to the seller
