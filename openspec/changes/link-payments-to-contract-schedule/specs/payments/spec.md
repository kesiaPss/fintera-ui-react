# link-payments-to-contract-schedule Delta Specs

## ADDED Requirements

### Requirement: Payment rows expose a contract reference

The payments list SHALL show a contract reference on every payment that belongs
to a contract, in both the desktop table and the mobile card. Selecting the
reference SHALL open the contract detail page.

#### Scenario: Contract reference is shown

- **WHEN** a payment row is rendered and the payment returns a contract guid
- **THEN** the row shows the contract reference
- **AND** selecting it opens `/contracts/:guid`

#### Scenario: Payment without a contract

- **WHEN** a payment has no contract reference
- **THEN** the row shows `—`
- **AND** selecting the row does not navigate

### Requirement: Selecting a payment opens the contract schedule

Selecting a payment SHALL open its contract's payment schedule tab, so staff
can review the installment context without searching for the contract.

#### Scenario: Open the schedule from the list

- **WHEN** the user selects a payment row that belongs to a contract
- **THEN** the app navigates to `/contracts/:guid?tab=cronograma`
- **AND** the contract detail page shows the schedule tab

#### Scenario: Actions do not navigate

- **WHEN** the user selects approve, reject, or review on a payment row
- **THEN** the row navigation does not trigger
- **AND** the corresponding action runs

#### Scenario: Review still reaches the detail

- **WHEN** the user selects the review action on a mobile payment card
- **THEN** the payment detail modal opens with its receipt and approval actions
