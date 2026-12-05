## 1. Wizard derivation

- [x] 1.1 In `ReserveWizard.jsx`, derive `policyPrima` (`minPrimaAmount`) and `policyReserveMin` and use them as the effective prima for cash validation and labels.
- [x] 1.2 Update `handleFinancingTypeChange`: bank seeds `downPayment = minPrimaAmount` and the derived reserve; cash keeps `downPayment = "0"` and seeds the reserve with `policyReserveMin`; clear per-modality errors.
- [x] 1.3 Extend the draft-restore clamps so restored bank/cash drafts land inside the derived bounds.
- [x] 1.4 Extend the reserve-clamping effect to bank (reserve follows the chosen prima) and to cash (reserve bounded by `policyPrima`).

## 2. Financing step UI

- [x] 2.1 In `ReserveStepFinancing.jsx`, render reserve + prima sliders for bank (reusing the direct controls) and reserve + payment date for cash; drop the free-form reserve input.
- [x] 2.2 Show the payment-plan section for bank and cash with the new rows (reservation, prima balance for bank, single balance payment; bank's date labeled "coordinated with the bank").
- [x] 2.3 Update validation: bank validates the prima window and the reserve-per-prima rule; cash validates the reserve against `policyPrima` and requires the date; bank requires no date.

## 3. Plan math and preview

- [x] 3.1 Add `buildBalancePlan` to `reserveMath.js` and use it for bank/cash rows; keep `buildPaymentPlan` for direct.
- [x] 3.2 Extend `buildPreviewPlan` to map `down_payment` and `full` rows so the API preview can replace the local plan for cash.
- [x] 3.3 Extend `useFinancingPreview.js` to accept and send `max_payment_date`, and enable it for cash once a date is picked (bank stays local).

## 4. Payload and rail

- [x] 4.1 In `ReserveWizard.jsx`, submit the effective prima for bank (`downPayment`) and `"0"` for cash; keep `maxPaymentDate` only for cash.
- [x] 4.2 Update `ReserveRail.jsx`: bank shows prima and balance `price − prima`; cash shows the reserve and balance `price − reserve` without a prima row.
- [x] 4.3 Update `index.jsx` submit wiring if the payload shape changes.

## 5. Contract detail

- [x] 5.1 Introduce the shared `hasPrima` helper and use it in `contracts/pages/detail/index.jsx` and `PaymentScheduleModal.jsx` so bank shows prima total, prima balance and financed.
- [x] 5.2 ~~Add the bank/cash payment-date field to the detail~~ — removed in task 10.17: Finance defines the windows, the editor is redundant.
- [x] 5.3 Add the "Regenerate schedule" action for approved contracts without payments, calling the API repair endpoint and refreshing the detail.
- [x] 5.4 ~~Add receipt upload for pending payment rows~~ — reverted by task 8.6 at the product's request: the admin records the bank's payment with the apply-payment action instead.

## 6. Locales

- [x] 6.1 Add/update ES keys in `src/locales/es.json` for the new controls, plan rows, date field and repair action.
- [x] 6.2 Mirror the keys in `src/locales/en.json`.

## 8. Bank payment window setting

- [x] 8.1 In `src/contexts/generalSettings.js`, add the bank payment window (now `bank_payment_due_months`, default 4) and include it in the synced keys list.
- [x] 8.2 In `src/features/settings/components/FinanceSettingsForm.jsx`, add the bank months field (1–100, default 4, inline validation) next to the cash months field; wire it to the API payload.
- [x] 8.3 In `ReserveStepFinancing.jsx`/`ReserveWizard.jsx`, show the bank estimate note ("estimated with the configured window; the bank confirms the final date"), passing the setting from `index.jsx`.
- [x] 8.4 Add ES/EN locale keys for the field and the estimate note (identical key sets).
- [x] 8.5 Update/add tests: settings form save/validation, wizard note rendering.

- [x] 8.6 Remove the admin receipt upload from the payment schedule (it was scoped, then dropped as redundant with the apply-payment action); reverted `PaymentRow`, panel/tab plumbing and the helper with its tests.

## 7. Verification

- [x] 7.1 Update tests: `ReserveWizard.test.jsx`, `reserveMath.test.js`, `reserveRules.test.js`, `index.test.jsx`, contract detail tests.
- [x] 7.2 `npm run lint`
- [x] 7.3 `npm run test:run`
- [x] 7.4 `npm run build`
- [x] 8.7 Drop the flat `reservation_min_amount` from the reserve rule: remove the wizard's floor lift (`policyReserveMin`, `minReserveForPrima`) and the `minReserveAmount` prop; the General page keeps no minimum field.

## 10. Cash mirrors bank with a months selector

- [x] 10.1 In `src/contexts/generalSettings.js`, add `cash_payment_due_months_min: 1` and `cash_payment_due_months_max: 12` to `DEFAULT_GENERAL_SETTINGS` and the `NUMBER_FIELDS` sync list.
- [x] 10.2 In `FinanceSettingsForm.jsx`, add the "Pago del saldo de contado (meses)" minimum/maximum fields (defaults 1/12) with 1–36 and min ≤ max inline validation, include them in `FIELDS` and the save payload; mirror the ES/EN labels and the `errorCashMonths` message exactly.
- [x] 10.3 In `ReserveWizard.jsx`, accept `cashMonthsMin`/`cashMonthsMax` (defaults from `DEFAULT_GENERAL_SETTINGS`), expose `limits.cashMonths = { minimum, maximum }` to the financing step, seed `downPayment = minPrimaAmount` for cash on type change (drop the `"0"` seeding), make cash reserve/validation/payload behave like bank, store `cashPaymentMonths` in the draft (old drafts with only a `maxPaymentDate` fall back to the minimum) and derive `maxPaymentDate = today + months` for the payload and preview.
- [x] 10.4 In `ReserveStepFinancing.jsx`, render reserve + prima sliders for cash like bank and replace the free date input with a months `<select>` (every integer in `[min, max]`, label "{count} meses") with the computed-date hint ("Vence el {date}"); the seller can only pick months inside the configured range.
- [x] 10.5 In `ReserveRail.jsx` and `reserveMath.js` (`buildBalancePlan`), show the cash prima row and single balance payment of `price − prima` with the computed date, matching bank.
- [x] 10.6 Enable the financing preview for cash with the computed `max_payment_date` and the declared prima (bank stays local).
- [x] 10.7 Add the ES/EN wizard keys (`cashMonthsLabel`, `cashMonthsOption`, `cashMonthsDueDate`) and remove the unused free-date cash keys (`reservations.maxPaymentDate`, `reservations.maxPaymentDateRequired`).
- [x] 10.8 Update tests: `ReserveWizard.test.jsx` (cash seeding/payload/plan/months options and clamping), `reserveMath.test.js` (cash plan with prima), `index.test.jsx` (FormData carries the prima and computed date), `FinanceSettingsForm.test.jsx` (load/save/validation of the new fields).
- [x] 10.9 `npm run lint`, `npm run test:run` and `npm run build` pass.
- [x] 10.10 Final product decision: replace the min/max months pair with a single `cash_payment_due_months: 6` (valid 1–100) in `DEFAULT_GENERAL_SETTINGS` and `NUMBER_FIELDS`; the API now exposes one value and no longer the pair.
- [x] 10.11 Replace the two Finance form fields with one numeric "Vencimiento del pago de contado (meses)" (default 6, 1–100, inline validation), included in the field list and save payload. The bank window moved to months (1–100, default 4) and sits next to it.
- [x] 10.12 In `ReserveWizard.jsx`, accept `cashPaymentDueMonths` (default from `DEFAULT_GENERAL_SETTINGS`), drop `cashMonthsMin`/`cashMonthsMax`, `limits.cashMonths` and the draft's `cashPaymentMonths`, and derive `maxPaymentDate = today + cashPaymentDueMonths` for the payload and preview; old drafts that only carry `maxPaymentDate` fall back to the setting.
- [x] 10.13 In `ReserveStepFinancing.jsx`, remove the months `<select>` and show a static due-date hint ("Vence el {date}") explaining that the deployment configures it; reserve + prima sliders and plan rows stay.
- [x] 10.14 Remove the ES/EN `cashMonthsMin`/`cashMonthsMax`/`cashMonthsHint`/`errorCashMonths` keys and the selector option keys; add `cashPaymentDueMonths` (+ hint) and the single cash due-date hint in both locales.
- [x] 10.15 Update `FinanceSettingsForm.test.jsx` (single field, 1–100 validation, payload), `ReserveWizard.test.jsx` (no selector, date from the configured months, stale draft months ignored) and `index.test.jsx` (FormData carries the date derived from the setting); `npm run lint`, `npm run test:run` and `npm run build` pass.

- [x] 10.16 Replace the cash and bank due hints with "El saldo vence el {date}" (ES/EN), using the configured months for each modality.

- [x] 10.17 Remove the "Fecha de pago del saldo" card (and its hint) from the contract Cronograma: the cash/bank windows come from Finance. API endpoint kept for compatibility; detail tests and locale keys cleaned.

## 9. Verification

- [ ] 7.5 Manual check with the API branch: create bank and cash reservations as admin and as seller, verify the plan rows, then approve and verify the detail's date edit and repair action.
