# Seller Collections

The seller workspace at `/vendedor/cobros` shows what the seller has to collect
next for each active contract, not the contract's total outstanding balance.

## Why the difference matters

A contract can have a balance of `L 1,130,000`, while the next amount to collect
is the reservation or the first installment (`L 50,000`). Showing only the
balance makes sellers think the customer must pay the full contract at once.

## Data source

`GET /api/v1/contracts` now includes, per contract:

- `next_payment`: `{ id, amount, due_date, payment_type, status, description,
  label, has_receipt, overdue_days }`
- flat compatibility fields: `next_payment_id`, `next_payment_amount`,
  `next_payment_date`, `next_payment_type`, `next_payment_label`

The repository computes it with one extra batched query for the page of
contracts (no N+1). The next payment is the earliest payment whose status is
`pending` or `submitted` and that has no receipt. Its label is derived from the
payment type:

| Type | Label |
| --- | --- |
| `reservation` | Reserva |
| `down_payment` | Prima |
| `installment` | Cuota N (from the schedule description) |
| `full` | Total (bank/cash remaining balance) |
| `advance`, `capital_repayment` | Abono a capital |

The API returns the label in Spanish; the UI localizes the label from
`payment_type` and the schedule description so English and Spanish stay in
sync.

## UI behavior

- The **Próximo cobro** column shows the next amount as the primary value, the
  type label and due date below it, and `Saldo: …` as secondary context.
- Rows are sorted by the next due date so urgent collections come first.
- The heading totals the next installments, not the contract balances.
- **Cobrar** opens `RegisterCollectionPanel` directly with the row's
  `next_payment`; it does not fetch the contract detail per row. The panel uses
  the same `payment.id` for the receipt upload.
- The panel is a right-side sheet with the expected amounts (installment plus
  late interest), the received amount (prefilled with the total, a lower amount
  registers a partial payment), transfer-only method, payment date, reference,
  receipt and an optional note. It shows the installment it applies to and the
  balance after the payment, and offers a WhatsApp reminder action that opens
  the composed message directly in WhatsApp (no in-app preview).
- If there is no pending payment, the row shows **Sin cuota pendiente** and the
  collect action is disabled.
- After a successful upload the list reloads so the next installment advances.

## Admin review of a collection

The amount the seller enters in the collection panel is sent as the multipart
`amount` field. The API stores it as `declared_amount` and returns it with each
payment; the contract balance is not touched until an admin approves.

When an admin reviews a submitted collection:

- The approval confirmation preloads `declared_amount` as the amount to credit
  and shows the scheduled installment plus late interest as read-only
  comparison context. The declared amount is already the total the seller
  reports as received, so the late interest is not added again (the seller
  panel prefills the expected total including mora).
- The confirmation and the payment detail show the collection context captured
  at upload: payment date, method, reference and note, so the reviewer can
  compare the receipt against the declaration.
- The admin can override the amount; the edited amount is what gets credited.
- Older receipts without a declared amount fall back to the scheduled
  installment plus interest.

Approvals recorded before this behavior existed credit the scheduled
installment. To correct one, an admin can **undo** the approval: the API
reverses the ledger entry, returns the payment to `submitted` and keeps
`declared_amount`, so re-approving uses the declared default.

## Tests

- API: `internal/models/contract_test.go` (selection and labels),
  `internal/repository/contract_repository_test.go` (batched query),
  `internal/handlers/contract_handler_test.go` (list payload).
- UI: `src/features/seller/pages/index.test.jsx`,
  `src/features/seller/components/RegisterCollectionPanel.jsx`,
  `src/features/payments/components/PaymentItem.test.jsx` (declared-amount
  approval and review context), `src/features/payments/pages/index.test.jsx`,
  `src/features/dashboard/pages/SellerDashboard.test.jsx` (panel focus and
  partial amount payload).
