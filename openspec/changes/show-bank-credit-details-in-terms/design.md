# Design: show-bank-credit-details-in-terms

## Context

The contract details screen (`src/features/contracts/pages/detail/index.jsx`)
was rebuilt during the UI redesign. The rebuild dropped the Financial tab that
`show-bank-credit-details` (2026-11) had added, and with it the only place the
customer's bank and credit stage were visible. The API still stores and returns
both fields on every bank contract, so the fix is presentation-only.

## Goals

- Restore the visibility of `bank_name` and `bank_credit_status` without
  reintroducing the removed Financial tab or an editing form.
- Keep the Terms card as the single place for financing facts.

## Decisions

### Display in the Terms card, read-only

The Terms card already lists the financing facts (type, months, rate, reserve,
prima, max payment date). The two bank rows fit there for `bank` contracts:
**Banco o institución financiera** and **Estado del crédito**, each falling
back to `—` when the customer left it unknown. Editing stays out of scope: the
API's `PATCH /contracts/:id` already accepts both fields, and admins can update
them through the existing contract edit flow when needed.

### Labels from a local map

The credit stage labels reuse the four API values (`not_started`,
`pre_qualified`, `pre_approved`, `approved`) under
`contracts.bankCreditStatuses.*`, matching the keys the previous Financial tab
used. An unknown value renders the raw value so nothing disappears silently.

### Bank-only

The rows render only when `financing_type === "bank"`; direct and cash
contracts never carried bank data, so hiding them keeps the card compact.

## Risks

- None functional: the fields are optional and already returned by the API.
- Old bank contracts created before migration `000021` show `—`, which is
  correct (the customer never reported a bank).
