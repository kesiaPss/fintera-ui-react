# contracts

## Purpose

Keep the admin contract details consistent with the financing information the
customer reports in the portal.

## ADDED Requirements

### Requirement: Show bank financing details in the Terms card

The contract details Terms card SHALL show the customer's reported bank and
credit status when `financing_type` is `bank`, falling back to `—` for unknown
values, and SHALL NOT render those rows for direct or cash contracts.

#### Scenario: Bank contract with reported details

- **WHEN** an admin opens a bank contract whose reservation reported a bank
  and a credit status
- **THEN** the Terms card shows the bank name and the localized credit-stage
  label

#### Scenario: Bank contract with unknown details

- **WHEN** a bank contract has no bank name or credit status (the customer
  chose "Aún no lo sé" or the contract predates the field)
- **THEN** both rows render `—`

#### Scenario: Non-bank contract

- **WHEN** an admin opens a direct or cash contract
- **THEN** the bank rows are not rendered
