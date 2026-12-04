## ADDED Requirements

### Requirement: Finance document requirements

The Finanzas settings page SHALL let an admin enable or disable the identity
and RTN document requirements for a reservation. It SHALL NOT show or send an
income-proof requirement. Saving SHALL send only the document fields that
actually changed, so unrelated finance settings keep their stored values.

#### Scenario: Only identity and RTN are configurable

- **WHEN** an admin opens the Documents section of Finanzas
- **THEN** the page shows the identity and RTN switches and no income-proof
  switch

#### Scenario: Toggle one document requirement

- **WHEN** an admin turns the RTN requirement off and saves
- **THEN** the request carries only `require_tax_document` and the other finance
  values are untouched

#### Scenario: Income proof is never sent

- **WHEN** an admin saves any finance setting
- **THEN** the settings cache and the request never include
  `require_income_proof`
