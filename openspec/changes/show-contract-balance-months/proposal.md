## Why

Bank and cash contracts do not store an installment term, so the contract
details screen showed "0 meses" in the KPI caption, the paid/created footer
and the Terms card — while the contract PDFs already display the real months
the balance waits, derived from the configured vencimiento. The sales team
sees contradictory numbers on the same contract.

## What Changes

- Show the balance months on the contract details screen for `bank` and
  `cash` contracts, derived from `created_at` → `max_payment_date` (or the
  deployment's configured window when the contract has no date yet), the same
  rule the API uses for the PDFs.
- Direct contracts keep showing their stored `payment_term`.
- No API changes: the contract payload already carries both dates.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: the contract details screen shows a financing term that is
  meaningful for every modality.

## Impact

- `src/features/contracts/utils/financing.js` (new `calendarMonthsBetween`
  and `displayPaymentTerm` helpers)
- `src/features/contracts/pages/detail/index.jsx` (three term displays)
- `src/features/contracts/utils/financing.test.js`,
  `src/features/contracts/pages/detail/index.test.jsx`
- Depends on FinteraAPI `fix-pdf-plazo-banco-contado` only conceptually: the
  UI works with existing payloads, including contracts that still carry the
  legacy stored term.
