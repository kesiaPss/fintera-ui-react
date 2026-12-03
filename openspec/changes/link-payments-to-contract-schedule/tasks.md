# Tasks: link-payments-to-contract-schedule

## 1. Contract links

- [x] 1.1 Add `src/features/payments/utils/contractLinks.js` with
  `paymentContractGuid`, `contractDetailPath` and `contractSchedulePath`.
- [x] 1.2 Add unit tests for the helpers.

## 2. Payments page

- [x] 2.1 Add a **Contract** column with the truncated guid linking to
  `/contracts/:guid`.
- [x] 2.2 Make rows navigate to `/contracts/:guid?tab=cronograma`; skip rows
  without a contract.
- [x] 2.3 Stop propagation on approve, reject and review actions.
- [x] 2.4 Wire the mobile card to open the schedule and expose **Review** for
  the payment detail.

## 3. Payment card and detail

- [x] 3.1 Show the contract reference on the mobile card and link it to the
  contract.
- [x] 3.2 Turn the contract reference in `PaymentDetailModal` into a link to the
  schedule tab.
- [x] 3.3 Add `onViewPayment` / `onOpenContract` props and PropTypes.

## 4. Internationalization

- [x] 4.1 Add `payments.contract` to `en.json` and `es.json`.

## 5. Tests

- [x] 5.1 Cover the contract link in the detail modal.
- [x] 5.2 Cover the mobile contract reference and the review action without
  triggering the card action.

## 6. Documentation

- [x] 6.1 Note the payments entry point in
  `documentation/features/payment-schedule.md`.

## 7. Verification

- [x] 7.1 `npx openspec validate --changes` passes.
- [x] 7.2 `npm run verify` (lint + test:run + build) passes.
