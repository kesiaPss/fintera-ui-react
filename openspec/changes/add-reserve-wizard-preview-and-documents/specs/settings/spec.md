## ADDED Requirements

### Requirement: Document requirement toggles in Finanzas

The Finanzas page SHALL let an admin choose which applicant documents a
reservation must carry, with one switch per document: identity, tax (RTN) and
income proof. Saving SHALL send only the document fields that actually changed,
so the other finance settings keep their stored values.

#### Scenario: Defaults shown on a fresh deployment

- **WHEN** an admin opens Finanzas on a deployment that never changed these
  settings
- **THEN** identity and tax are switched on and the income proof is off

#### Scenario: Toggling one requirement

- **WHEN** an admin turns the income proof on and saves
- **THEN** the request carries only `require_income_proof` and the other finance
  values are untouched

#### Scenario: Copy explains the consequence

- **WHEN** an admin reads a document switch
- **THEN** its helper text says what sellers must attach before creating the
  reservation
