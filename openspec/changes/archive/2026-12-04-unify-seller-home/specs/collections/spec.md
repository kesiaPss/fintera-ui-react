## MODIFIED Requirements

### Requirement: Register collection captures the proof

The system SHALL open a right-side panel (not a centered dialog) with the
collection context: client, installment N of M, project/lot, payment status,
the expected amounts (installment and, when overdue, the late interest and the
expected total), the received amount, the method, the payment date and
reference, a receipt picker and an optional note. The received amount SHALL be
prefilled with the expected total and MAY be edited to a partial amount, with a
hint that a smaller amount registers a partial payment. The method SHALL be
transfer-only. The panel SHALL show which installment the payment applies to
and the balance after the registered payment. Submitting SHALL create the
collection record (amount, method, date, reference, note) and upload the
receipt for the same payment shown in the context, through the existing receipt
endpoint. The panel SHALL also offer a secondary action that opens WhatsApp
with the payment-reminder message already composed for that client and
installment.

#### Scenario: Seller registers a full collection

- **WHEN** the seller keeps the prefilled amount, attaches the transfer
  receipt and submits
- **THEN** the collection is registered for the expected total and the receipt
  is uploaded for the payment shown in the panel
- **AND** the payment moves to "En revisión"

#### Scenario: Seller registers a partial collection

- **WHEN** the seller edits the received amount to less than the expected total
- **THEN** a hint confirms a partial payment will be registered
- **AND** submitting registers the collection for the entered amount

#### Scenario: Panel shows the resulting balance

- **WHEN** the seller reviews the panel before submitting
- **THEN** it shows the installment the payment applies to and the balance
  after the payment

#### Scenario: Seller uploads a receipt

- **WHEN** the seller selects a file in the panel and submits
- **THEN** the receipt is uploaded for the same payment id shown in the panel
- **AND** the payment moves to "En revisión"

#### Scenario: Seller sends the reminder from the panel

- **WHEN** the seller selects the WhatsApp action in the panel
- **THEN** WhatsApp opens with the payment reminder already composed and no
  in-app preview is shown
