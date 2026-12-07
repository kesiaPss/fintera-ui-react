# Tasks: show-bank-credit-details-in-terms

## 1. Terms card display

- [x] 1.1 In `src/features/contracts/pages/detail/index.jsx`, add the
      **Banco o institución financiera** row (raw value, `—` when unknown) and
      the **Estado del crédito** row (label from `contracts.bankCreditStatuses.*`,
      `—` when unknown) to the Terms card, rendered only for
      `financing_type === "bank"`.
- [x] 1.2 Add the labels to `src/locales/es.json` and `src/locales/en.json`:
      `contracts.bankName`, `contracts.bankCreditStatus` and
      `contracts.bankCreditStatuses.{not_started,pre_qualified,pre_approved,approved}`.

## 2. Tests

- [x] 2.1 In `src/features/contracts/pages/detail/index.test.jsx`, cover:
      a bank contract with both values shows them under the friendly labels; a
      bank contract without values renders `—` for both rows; direct contracts
      do not render the rows.

## 3. Validation

- [x] 3.1 `npm run lint` passes (pre-existing warnings unchanged).
- [x] 3.2 `npx vitest run src/features/contracts` passes (14 files).
- [x] 3.3 `npm run build` passes.
