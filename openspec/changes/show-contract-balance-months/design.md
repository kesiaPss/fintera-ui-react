# Design: show-contract-balance-months

## Context

Bank and cash contracts never store an installment term (`payment_term = 0`
now that the API normalizes it; older contracts carry a meaningless 12 the
wizards sent for every modality). The contract details screen read the raw
`payment_term` in three places, so bank and cash contracts displayed
"0 meses" — while the generated PDFs already show the real months derived
from the contract's dates.

## Decisions

### Mirror the API's PDF rule

The screens compute the displayed term with the same rule the contract PDFs
use: direct keeps the stored `payment_term`; bank and cash count the whole
calendar months between `created_at` and `max_payment_date` (floored,
minimum 1), falling back to the deployment's configured window
(`bank_payment_due_months` / `cash_payment_due_months`) when the contract has
no date yet. One helper (`displayPaymentTerm`) keeps every surface in sync
with `pdfPaymentTermLabel` on the API.

### Time-zone safe month counting

Both dates are compared as `YYYY-MM-DD` strings: the API stores the due date
as a date-only column and `created_at` as a timestamp, so constructing
`Date` objects would shift the calendar day in negative UTC offsets and
 occasionally drop one month.

### Scope

Only the contract details screen (KPI caption, paid/created footer, Terms
card "Meses"). The payment schedule modal keeps computing the monthly
installment from the stored term because bank and cash contracts have no
monthly installment at all.
