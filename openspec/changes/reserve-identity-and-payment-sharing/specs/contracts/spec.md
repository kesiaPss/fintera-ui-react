## ADDED Requirements

### Requirement: Reservation clients use the Honduran identity and RTN formats

The reservation wizard SHALL format the client identity as `0999-1999-00999`
(13 digits) and the RTN as `0999-1999-00999-0` (14 digits) while typing, when
restoring a draft and when selecting an existing client, SHALL reject other
lengths for new clients with per-field errors, SHALL require the RTN for new
clients, and SHALL send both values to the API as digits only.

#### Scenario: Dashes while typing

- **WHEN** the seller types `0801199000001` in the identity field or
  `08011999009990` in the RTN field of the new-client form
- **THEN** the inputs read `0801-1990-00001` and `0801-1999-00999-0`

#### Scenario: Incomplete identity blocks the step

- **WHEN** the seller tries to continue with a new client whose identity has
  fewer than 13 digits or whose RTN has fewer than 14 digits
- **THEN** the offending field shows the same invalid-format message the user
  forms use and the wizard stays on the client step

#### Scenario: RTN required for new clients

- **WHEN** the seller tries to continue with a new client and the RTN is empty
- **THEN** the RTN field shows the required message and the wizard stays on
  the client step

#### Scenario: Digits-only payload

- **WHEN** the reservation is created with a formatted identity and RTN
- **THEN** the API body carries `user[identity]` and `user[rtn]` without dashes

### Requirement: Reservation documents are identity and RTN only

The reservation wizard SHALL NOT request a proof of income, SHALL render the
RTN as its own applicant-document row with the same Required/Optional badge,
upload, remove and inline error behavior as the identity row, and SHALL count
only required rows among identity and RTN in its progress indicator.

#### Scenario: Income proof is not requested

- **WHEN** the seller reaches the documents step
- **THEN** the applicant documents list shows only the identity row, the RTN
  row and the optional reservation receipt

#### Scenario: RTN row mirrors the identity row

- **WHEN** the deployment requires the RTN document and the seller opens the
  documents step
- **THEN** the RTN row shows the Required badge, blocks the submission while
  no file is attached, and accepts the upload like the identity row

### Requirement: Reservation shareable payment accounts

The reservation wizard SHALL load the project's payment accounts and, in the
documents step, SHALL list them below the reservation receipt with the full
account number and a per-account copy action, without blocking the reservation
when the accounts cannot be loaded.

#### Scenario: Accounts listed with the default first

- **WHEN** the project has payment accounts and the seller reaches the
  documents step
- **THEN** the transfer-details section lists the accounts with the default
  one first, showing bank, account type, full number and currency

#### Scenario: Copy shares the transfer details

- **WHEN** the seller taps "Copy details" on an account
- **THEN** the clipboard receives the account details including the full
  number and the reservation amount, and a success toast confirms the copy

#### Scenario: Accounts unavailable

- **WHEN** the payment-accounts request fails or the project has none
- **THEN** the section shows an explanatory empty message and the reservation
  can still be created
