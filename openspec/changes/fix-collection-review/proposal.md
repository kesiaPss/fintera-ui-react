## Why

Seller collections can be registered with a partial amount, but the admin review
does not honor what the seller declared: the approval modal preloads the
scheduled installment instead of the declared amount, and because the approval
request always sends that amount, approving a 95,000 partial collection credits
195,000 to the contract. Separately, typing in the collection panel moves focus
to the amount field after a single character, so the reference, date and note
cannot be entered reliably.

## What Changes

- Prefill the admin approval amount with the amount the seller declared with the
  receipt (`declared_amount`) for payments in review, instead of the scheduled
  installment. Late interest is not added on top because the declared amount is
  already the total the seller received.
- Show the seller-declared amount, expected installment and collection context
  (payment date, method, reference and note) in the admin review so the
  reviewer can compare the receipt against the declaration.
- Keep the admin able to override the amount before approving.
- Fix the shared dialog focus handling so a parent re-render with a new
  `onClose` callback no longer moves focus to the first field while the user is
  typing in another field.
- Update the ES/EN approval copy and the payment/receipt documentation to
  describe the declared-amount default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `payments`: approval of a submitted payment defaults to the seller-declared
  amount, exposes the declaration for review, and still allows an admin
  override.
- `navigation-shell`: an open dialog keeps focus on the field being edited when
  its parent re-renders; focus management runs only when the dialog opens or
  closes.

## Impact

- `src/shared/ui/Dialog.jsx` and its primitives tests
- `src/features/payments/components/PaymentItem.jsx` (approval modal, payment
  card and detail modal) and tests
- `src/features/payments/pages/index.jsx` (page-level approval flow) and tests
- `src/features/payments/utils/approval.js` (shared approval defaults)
- `src/locales/es.json` and `src/locales/en.json`
- `src/features/docs/content/{es,en}/payments/approving-payments.md` and
  `documentation/features/seller-collections.md`
- Uses the existing API contract: `upload_receipt` stores the seller amount as
  `declared_amount` and the approval endpoint uses it as the default when no
  amount is sent. No backend change is required.
