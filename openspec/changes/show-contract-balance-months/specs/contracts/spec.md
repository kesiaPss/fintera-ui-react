# contracts

## Purpose

Keep the admin contract details consistent with the financing information the
customer reports in the portal.

## ADDED Requirements

### Requirement: Show a financing term for every modality

The contract details screen SHALL display a financing term that is meaningful
for the contract's modality: direct contracts keep their stored
`payment_term`, while bank and cash contracts show the whole calendar months
between the contract creation date and its `max_payment_date` (floored,
minimum 1), falling back to the deployment's configured
`bank_payment_due_months` / `cash_payment_due_months` window when the contract
has no payment date. The stored `payment_term` SHALL NOT override the derived
months for bank and cash contracts.

#### Scenario: Bank contract with a payment date

- **WHEN** an admin opens a bank contract created on 2026-03-15 whose
  `max_payment_date` is 2026-11-15
- **THEN** the term shows "8 meses" in the KPI caption, the paid/created
  footer and the Terms card

#### Scenario: Stored term does not override the real dates

- **WHEN** a bank contract stores `payment_term = 12` from a legacy wizard
- **THEN** the screen shows the derived months, not the stored term

#### Scenario: Bank contract pending approval

- **WHEN** a bank contract has no `max_payment_date` and the deployment
  configures 8 months
- **THEN** the term shows "8 meses"

#### Scenario: Direct contract

- **WHEN** an admin opens a direct contract with `payment_term = 24`
- **THEN** the term shows "24 meses"
