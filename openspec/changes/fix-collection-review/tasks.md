## 1. Dialog focus stability

- [x] 1.1 Update `src/shared/ui/Dialog.jsx`: keep the latest `onClose` in a ref, use it in the Escape handler, and reduce the focus/scroll/key listener effect dependencies to `[open]`
- [x] 1.2 Add a regression test in `src/shared/ui/__tests__/primitives.test.jsx` with a controlled input inside a dialog whose `onClose` changes on every render: typing keeps focus in the input and the value stays there
- [x] 1.3 Add a test in `src/features/dashboard/pages/SellerDashboard.test.jsx` that opens the collection panel, types in `Referencia` and in `Nota`, and asserts both fields keep focus and value

## 2. Approval defaults and review context

- [x] 2.1 Add `approvalDefaults(payment)` to `src/features/payments/utils/approval.js` with unit tests for submitted + declared, submitted without declaration, and pending payments
- [x] 2.2 Use the helper in `src/features/payments/components/PaymentItem.jsx` when opening `ApproveModal` so `editAmount` starts at `declared_amount` and `editInterest` starts at 0 for submitted payments
- [x] 2.3 Use the helper in `src/features/payments/pages/index.jsx` where `editAmount` / `editInterest` are initialized from `approvalPayment`
- [x] 2.4 Show the declared amount and the scheduled installment as comparison context in `ApproveModal`; show payment date, method, reference and collection note when present
- [x] 2.5 Show the declared amount for submitted rows in the payments table (`src/features/payments/pages/index.jsx`) and the payment card (`src/features/payments/components/PaymentItem.jsx`), and in `PaymentDetailModal`
- [x] 2.6 Make `PaymentDetailModal` show the declared amount as the amount to credit for submitted payments while keeping the scheduled installment as the amount due
- [x] 2.7 Add tests in `src/features/payments/components/PaymentItem.test.jsx`: declared partial collection preloads the declared amount, interest stays at 0, approving sends `paid_amount` equal to the declaration, and an edit overrides it
- [x] 2.8 Add the same declared-amount approval test to `src/features/payments/pages/index.test.jsx`
- [x] 2.9 Add a seller-side test asserting the panel submits the edited partial amount in the `amount` field even when it differs from the expected total

## 3. Copy and documentation

- [x] 3.1 Add `payments.declaredAmount`, `payments.declaredAmountHint` and `payments.collectionContext` keys to `src/locales/es.json` and `src/locales/en.json`
- [x] 3.2 Update `src/features/docs/content/es/payments/approving-payments.md` and `src/features/docs/content/en/payments/approving-payments.md` to state that a submitted collection preloads the seller-declared amount and that the admin can override it
- [x] 3.3 Update `documentation/features/seller-collections.md` with the admin review behavior for partial declarations

## 4. Verification

- [x] 4.1 Run `npm run lint` and fix reported issues
- [x] 4.2 Run `npm run test:run` and fix failing tests
- [x] 4.3 Run `npm run build` and confirm the production bundle builds
- [x] 4.4 Run `openspec validate fix-collection-review --strict` and fix any spec issue
