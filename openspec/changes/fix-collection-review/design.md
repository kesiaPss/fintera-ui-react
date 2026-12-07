## Context

Sellers register collections from the unified seller home and the collections
workspace through `RegisterCollectionPanel`. The panel sends the received amount
as the multipart `amount` field; the API stores it as `declared_amount` and
returns it with each payment. The API contract already states that an approval
uses the declared amount as the default when the approval request does not send
one (`fintera-api-go/docs/architecture/api-and-auth.md`, `data-model.md`), and
`EffectivePaidAmount` implements that fallback.

Two frontend gaps break the flow:

1. The admin approval modal preloads `payment.amount` (the scheduled
   installment) instead of `declared_amount`, and always sends a `paid_amount`,
   so the API receives an explicit override that credits the full installment.
2. `Dialog` re-runs its focus-management effect whenever `onClose` changes
   identity. Callers pass inline callbacks, so each keystroke re-renders the
   panel, the effect moves focus to the first field (the amount) and the user
   cannot type in the reference, date or note.

## Goals / Non-Goals

**Goals:**

- Default the admin approval amount to the seller-declared amount for submitted
  payments, keep the scheduled installment visible as comparison context, and
  preserve the admin override.
- Show the declared amount and collection context (date, method, reference,
  note) in the review surfaces.
- Keep dialog focus on the field being edited across parent re-renders.
- Align the frontend spec and user documentation with the existing API contract.

**Non-Goals:**

- Changing the API contract, storage or ledger behavior.
- Blocking partial approvals or enforcing a minimum amount.
- Redesigning the collection panel or the approval modal beyond the declared
  amount context.

## Decisions

### Approval defaults come from `declared_amount`, with interest at zero

Add `approvalDefaults(payment)` in `src/features/payments/utils/approval.js`:
for `status === "submitted"` with `declared_amount > 0` it returns the declared
amount as the amount and `0` as interest; otherwise it returns the current
`amount` / `interest_amount` defaults. Both approval entry points
(`PaymentItem` and the payments page) use it.

The declared amount is the total the seller says was received: the panel
prefills the expected installment plus the late interest, so adding
`interest_amount` again would double-count it. The API's `paid_amount` is the
total credit; the request's `amount`/`interest_amount` are not used by the
approval service. Setting interest to zero keeps the UI total equal to the
declared amount.

Alternative considered: prefill `declared_amount - interest_amount` in the amount
field and keep the interest field. It produces the same total but misrepresents
the declaration and can go negative when the partial amount is below the
interest. Rejected.

Alternative considered: omit `paid_amount` when the admin does not edit the
amount so the API uses its own fallback. It matches the contract wording but
requires tracking whether the field was edited and hides the approved amount
from the request. Sending the declared default explicitly is simpler and has the
same result. Rejected.

### Dialog focus runs only on open/close

Keep the latest `onClose` in a ref updated by its own effect, use
`onCloseRef.current` in the Escape handler, and reduce the focus/scroll/key
effect dependencies to `[open]`. The effect then runs on the open transition and
on close, preserving scroll lock, focus trap and focus restoration while
ignoring re-renders that only change callback identities.

Alternative considered: memoize `onClose` in every caller. Rejected because the
panel creates its own inline callback and the bug affects every dialog, so the
fix belongs in the shared primitive.

### Review context is read from existing payment fields

Use `declared_amount`, `payment_date`, `payment_method`, `collection_note` and
the existing `authorization_number` / `payer_account_name`; the API already
returns them. No new endpoints or fields are needed.

## Risks / Trade-offs

- [Approvals already recorded at the scheduled amount] → Existing wrong
  approvals are not rewritten automatically. Operators can undo the approval
  (the API reverses the ledger entry, returns the payment to `submitted` and
  keeps `declared_amount`) and approve again with the declared default.
- [Admins approve a partial amount without noticing the remainder] → The review
  shows the declared amount next to the scheduled installment so the difference
  is explicit, and the admin can still override.
- [Old receipts without a declared amount] → The helper falls back to the
  previous defaults (installment plus interest), so historical behavior is
  unchanged.
