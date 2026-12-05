## Why

The seller and admin reservation wizard still prices cash and bank
reservations with the legacy flat reserve and without a prima, so the plan it
shows disagrees with the direct-financing logic and with the schedule the API
generates. Once a bank contract is approved there is also no way to record the
date the bank sets.

## What Changes

- Reservation wizard, financing step:
  - **Cash**: adjustable reserve (minimum = the policy reserve share of the
    derived prima, e.g. 45,000 for a 300,000 lot with prima 30% and reserve
    50%) plus the customer's payment date; no prima field.
  - **Bank**: adjustable reserve and prima sliders with the same configured
    bounds as direct, no payment date; the single remaining payment is shown
    as "date coordinated with the bank".
  - Both modalities show the payment plan rows (reservation, prima balance
    for bank, single balance payment) instead of a blank section.
- Submit: bank sends `down_payment`; cash keeps sending `0`.
- Contract detail and payment schedule treat bank as a prima-bearing
  modality (prima total, prima balance, financed = price − prima).
- Contract detail, approved bank/cash contracts:
  - A "Regenerate schedule" action repairs approved contracts that have no
    payments. The per-contract payment date editor is removed: the Finance
    settings define the cash and bank windows.
- General settings: a new finance field `bank_payment_due_months` (1–100
  months, default 4) sets the provisional window for the bank's "Pago total"
  when the bank has not confirmed a date. The bank wizard block shows the
  estimate and the per-contract date stays editable in the detail. The cash
  window sits next to it as a single numeric months field.
- Locales (ES/EN) updated for the new copy and validation messages.

## Capabilities

### New Capabilities
- `reservation-wizard`: the seller/admin reservation wizard's financing step —
  the amounts requested per modality, the bounds derived from the deployment
  policy, the payment-plan breakdown shown and the payload submitted.

### Modified Capabilities
- `contracts`: new concerns added to the contract detail — the bank prima is
  recognized as a prima-bearing modality and a missing schedule can be
  regenerated. The per-contract payment date editor is removed.
- `settings`: the finance settings gain the bank payment window
  (`bank_payment_due_months`), persisted with the section's partial save.

## Impact

- `src/features/projects/pages/reserve/` — `ReserveWizard.jsx`,
  `ReserveStepFinancing.jsx`, `reserveMath.js`, `reserveRules.js`,
  `ReserveRail.jsx`, `useFinancingPreview.js` (bank/cash previews with a
  payment date).
- `src/features/contracts/` — detail page, `PaymentScheduleModal.jsx`,
  schedule repair action.
- `src/features/settings/components/FinanceSettingsForm.jsx` and
  `src/contexts/generalSettings.js` — the new bank payment window.
- `src/locales/es.json`, `src/locales/en.json`.
- Tests: reserve wizard, reserve math/rules, contract detail, settings form.
- Depends on the API change of the same name (`align-cash-bank-financing`).
