## MODIFIED Requirements

### Requirement: Payment approval and rejection

Authorized users SHALL be able to approve or reject a payment and SHALL see the
updated state after the action. Approval SHALL require a confirmation naming the
amount and client, and rejection SHALL require a reason and SHALL NOT be placed
next to approval. When a submitted payment carries the amount the seller declared
with the receipt, the confirmation SHALL prefill that declared amount instead of
the scheduled installment and SHALL allow the authorized user to override it.

#### Scenario: Approve a payment

- **WHEN** an authorized user approves a pending payment
- **THEN** a confirmation names the amount and the client
- **AND** after confirming, the payment is marked approved
- **AND** the payment statistics refresh

#### Scenario: Approve a partial collection

- **WHEN** a seller declared 95,000 with the receipt for an installment of 195,000
- **THEN** the approval confirmation shows 95,000 as the amount to approve
- **AND** it shows the 195,000 scheduled installment as comparison context
- **AND** approving without edits credits the declared 95,000

#### Scenario: Override the declared amount

- **WHEN** the authorized user edits the amount in the approval confirmation
- **THEN** the edited amount is the one approved and credited

#### Scenario: Reject a payment

- **WHEN** an authorized user rejects a payment
- **THEN** a reason is required
- **AND** the payment status reflects the rejection

#### Scenario: Apply a pending payment from its review modal

- **WHEN** an admin opens a pending or overdue payment for review
- **THEN** a warning tag states that applying it will mark the payment as paid
- **AND** an Apply payment action opens the amount confirmation dialog
- **WHEN** the admin confirms the amount
- **THEN** the payment is applied and the payment list refreshes

## ADDED Requirements

### Requirement: Review shows the seller collection declaration

For a submitted payment, the system SHALL show the amount the seller declared
with the receipt, the scheduled installment it applies to, and the collection
context captured at upload (payment date, method, reference and note) so an
admin can compare the receipt against the declaration before approving.

#### Scenario: Admin reviews a partial collection

- **WHEN** an admin opens a submitted payment whose receipt declares a partial amount
- **THEN** the review shows the declared amount and the scheduled installment separately
- **AND** it shows the reference and note entered by the seller

#### Scenario: Older receipt without a declaration

- **WHEN** a submitted payment has no declared amount
- **THEN** the approval confirmation falls back to the scheduled installment plus interest
