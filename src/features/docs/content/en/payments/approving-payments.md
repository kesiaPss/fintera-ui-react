# Approving, rejecting, and undoing payments

> **Admin only.** These actions move money in the contract ledger.

## Approve

When you approve a payment:

1. The payment becomes **paid** and gets today's payment date.
2. A **credit** is written to the contract ledger, reducing the balance.
3. If the amount received is greater than the installment plus interest, the **excess is applied to future installments** (see [Capital repayments and readjustments](/docs/capital-repayments)).
4. If the contract balance reaches zero, the contract is **closed automatically**.

When you approve a submitted payment with a receipt, the confirmation **preloads the amount the seller declared** when registering the collection, not the scheduled installment. Review the receipt and compare it with the expected installment shown for reference. You can adjust the amount before approving; that amount is the one credited to the ledger.

For pending or overdue payments without a declared amount, the default is the installment plus its interest. You can lower or raise it; any excess above the obligation is treated as a capital repayment. Approving a **capital repayment** payment applies the whole amount to pending installments.

Admins can also apply a pending or overdue payment directly from its **Review** window using **Apply Payment**. The warning explains that the action will mark the payment as paid before the amount confirmation opens.

A **reservation** payment cannot be approved until the contract itself is approved. The Approve button stays disabled in that case.

## Reject

Only **submitted** payments can be rejected. Enter a reason so the customer knows what to fix. The customer can upload a new receipt.

## Undo

Undoing an approved payment:

- returns it to **submitted**,
- writes a **reversal** entry to the ledger,
- clears the paid amount and payment date.

Use it to correct an accidental approval, then re-approve or reject.

## Related

- [Payments inbox and review queue](/docs/payment-inbox)
- [Capital repayments and readjustments](/docs/capital-repayments)
- [Payment types and statuses](/docs/payment-types-and-statuses)
