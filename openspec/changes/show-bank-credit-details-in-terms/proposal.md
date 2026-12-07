## Why

FinteraAPI stores the bank and credit-application stage a customer reports in
the portal's bank financing step (`bank_name`, `bank_credit_status`), and the
contract payload carries both. The redesigned contract details screen dropped
the old Financial tab that used to show them, so the sales team can no longer
see which bank the customer intends to use or how far the credit process has
advanced.

## What Changes

- Show **Banco o institución financiera** and **Estado del crédito** in the
  contract details Terms card when the financing modality is `bank`.
- Read-only display: the values come from the reservation and stay editable
  through the API's contract update endpoint; the terms card does not turn
  into a form.
- Friendly labels for the four credit stages in Spanish and English, with
  `—` when the customer left the value unknown ("Aún no lo sé").
- No changes to routes, API calls, or data flow: the contract payload already
  carries both fields.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: the contract details Terms card exposes the bank-financing
  information the customer reported.

## Impact

- `src/features/contracts/pages/detail/index.jsx` (Terms card rows)
- `src/locales/es.json`, `src/locales/en.json` (bank name, credit status and
  the four stage labels)
- `src/features/contracts/pages/detail/index.test.jsx` (display scenarios)
- Depends on FinteraAPI `add-bank-credit-details` (already deployed): the
  fields are optional, so the UI keeps working before older contracts have
  them.
