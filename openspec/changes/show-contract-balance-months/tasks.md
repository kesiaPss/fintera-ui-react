# Tasks: show-contract-balance-months

## 1. Term rule

- [x] 1.1 In `src/features/contracts/utils/financing.js`, add
  `calendarMonthsBetween` (whole calendar months between two `YYYY-MM-DD`
  values, floored, minimum 1, time-zone safe) and `displayPaymentTerm`
  (direct keeps the stored `payment_term`; bank and cash derive the months
  from `created_at` → `max_payment_date`, falling back to the configured
  `bank_payment_due_months` / `cash_payment_due_months` windows when the
  contract has no date).
- [x] 1.2 In `src/features/contracts/pages/detail/index.jsx`, replace the raw
  `contract.payment_term` reads with `displayTerm` in the KPI caption, the
  paid/created footer line and the Terms card "Meses" row.

## 2. Tests

- [x] 2.1 Unit tests for `calendarMonthsBetween` and `displayPaymentTerm`
  (stored term ignored for bank/cash, date derivation, settings fallback,
  defaults without policy).
- [x] 2.2 Screen tests: a bank contract storing `payment_term: 12` shows the
  derived "8 meses" everywhere the term is displayed, and a bank contract
  without a payment date falls back to the configured window.

## 3. Validation

- [x] 3.1 `npx vitest run src/features/contracts` passes (14 files).
- [x] 3.2 `npm run test` passes (159 files).
- [x] 3.3 `npm run lint` and `npm run build` pass.
