## ADDED Requirements

### Requirement: Payment plan comes from the API preview

The reservation wizard SHALL render the step-2 payment plan from
`GET /api/v1/public/financing/preview` for the current price, reserve, prima and
term, debounced and guarded against stale responses. While the request is
pending, failing or unavailable, the wizard SHALL show its local computation so
the step never goes blank.

#### Scenario: Preview replaces the local rows

- **WHEN** the preview for the current plan arrives
- **THEN** the plan table shows the API's amounts, dates and payment count

#### Scenario: Preview unavailable

- **WHEN** the preview request fails
- **THEN** the plan table keeps the locally computed rows and the step still
  validates

#### Scenario: A late answer cannot overwrite a newer plan

- **WHEN** the seller changes the prima again before the first response lands
- **THEN** only the response matching the current plan is displayed

#### Scenario: Pricing rejected by the API

- **WHEN** the preview answers a pricing code
- **THEN** the matching field shows the same error the local validation would
  have shown, and continuing stays blocked

### Requirement: Document requirements follow the deployment settings

The wizard SHALL mark each applicant document Required or Optional from
`require_identity_document`, `require_tax_document` and `require_income_proof`,
count only required documents in its progress indicator, and block the creation
while a required document is missing. A `422 IDENTITY_DOCUMENTS_REQUIRED`
response SHALL highlight the rows named in its `missing` list.

#### Scenario: Optional documents do not block

- **WHEN** the deployment marks the income proof optional and the seller attaches
  nothing
- **THEN** the reservation is created and the progress counter ignores that row

#### Scenario: Required document missing

- **WHEN** the deployment requires the identity document and it is not attached
- **THEN** "Crear reserva" is blocked with an inline error on that row and no
  request is sent

#### Scenario: Server names a missing document

- **WHEN** the API answers `IDENTITY_DOCUMENTS_REQUIRED` with `missing: ["rtn"]`
- **THEN** the RTN row shows the error inline instead of a generic banner

### Requirement: Reservation receipt uploaded with the created reservation

The wizard SHALL let the seller attach the reservation receipt before creating
the reservation and, once the contract is created, upload that file to the
reservation payment returned by the create response.

#### Scenario: Receipt attached and reservation created

- **WHEN** the seller attaches a receipt and the create response carries a
  reservation payment
- **THEN** the receipt is uploaded to that payment and the success message
  confirms both

#### Scenario: Receipt upload fails

- **WHEN** the contract is created but the receipt upload fails
- **THEN** the reservation stays created and a warning tells the seller to upload
  the receipt from the reservation payment

#### Scenario: No payment in the response

- **WHEN** the create response carries no reservation payment
- **THEN** the wizard skips the upload silently and reports the reservation as
  created
