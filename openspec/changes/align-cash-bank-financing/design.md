## Context

The wizard (`src/features/projects/pages/reserve/`) drives every amount from
the deployment settings (`minReservePercent`, `downPaymentMinPercent`,
`downPaymentMaxPercent`, `paymentTermMin/Max`). Today `handleFinancingTypeChange`
forces `downPayment = "0"` for bank and cash, the non-direct block shows a
free-form reserve input plus a required payment date, and
`validateFinancingFields` skips the prima rules for both modalities
(`validateReserveAmount(value, 0, ...)`).

The direct branch computes `minPrimaAmount = price × downPaymentMinPercent`
and `minimumReserveAmount(prima, minReservePercent)`; that same arithmetic is
what cash and bank must now use. `buildPaymentPlan` always builds a
monthly-installment plan, so bank/cash need a different shape.
`useFinancingPreview` only enables for direct and never sends
`max_payment_date`.

The contract detail (`src/features/contracts/pages/detail/index.jsx`) and
`PaymentScheduleModal.jsx` compute `isDirectFinancing` as "not cash and not
bank", so bank's prima is invisible. The detail's PATCH usage only covers
notes; the API exposes schedule-field updates and a repair endpoint as part
of the API change of the same name.

## Goals / Non-Goals

**Goals:**
- One shared derivation for the policy prima and its reserve, used by every
  modality.
- Bank asks for reserve + prima and no date; cash asks for reserve + date.
- The plan table renders per-modality rows for direct, bank and cash.
- Approved bank/cash contracts can receive the bank's date, a regenerated
  schedule.

**Non-Goals:**
- Changing the direct financing step.
- Changing the financing summary/uploads pages (the `financing` spec).
- Adding new settings; the bounds come from the existing ones.
- Bank integrations.

## Decisions

1. **Derive a policy prima for every modality.**
   `policyPrima = minPrimaAmount` (price × `downPaymentMinPercent`) and
   `policyReserveMin = minimumReserveAmount(policyPrima, minReservePercent)`.
   Bank lets the seller adjust the prima inside `[minPrimaAmount,
   maxPrimaAmount]`; cash has no prima field but its reserve is bounded by
   `[policyReserveMin, policyPrima]`. Alternative: a free-form reserve for
   bank/cash — rejected because it re-introduces the flat-minimum drift this
   change removes.

2. **Type switch resets amounts per modality.** `handleFinancingTypeChange`
   sets `downPayment` to `minPrimaAmount` for bank (today it forces `"0"`),
   keeps `"0"` for cash, and seeds the reserve with `policyReserveMin` when
   the current value falls outside the new bounds. Draft restore applies the
   same clamps, so an old draft cannot submit an invalid plan.

3. **Single-payment plan builder.** New `buildBalancePlan` in
   `reserveMath.js` returns `{ reserveAmount, reserveDate, primaBalance,
   primaDate, balance, balanceDate, paymentCount }` — bank includes the prima
   row, cash does not; the balance date is the chosen date for cash and
   "coordinated with the bank" for bank. `buildPreviewPlan` gains branches
   for `full`/`down_payment` rows so the API preview can replace the local
   plan for bank/cash too.

4. **Validation per modality.** `validateFinancingFields` passes the effective
   prima to `validateReserveAmount` (the chosen prima for bank, the policy
   prima for cash) and requires the payment date only for cash. The bank
   prima is validated against the configured window like direct.

5. **Preview enablement.** `useFinancingPreview` accepts `maxPaymentDate` and
   enables for bank/cash only when the modality has one (cash: always once a
   date is picked; bank: only after the admin records one — inside the wizard
   that means never, so bank uses the local plan).

6. **Bank is prima-bearing in the detail.** Introduce a shared helper
   (`hasPrima = type is direct or bank`) used by the detail page and the
   schedule modal, replacing the `isDirectFinancing` literal checks. Zero-prima
   legacy bank contracts keep rendering without a prima row.

7. **Detail actions.** Three additions to the contract detail, all gated by
   status and modality:
   - The per-contract date editor is not shown: the Finance settings define
     the cash and bank windows, so the schedule date comes from them.
   - "Regenerate schedule" action when the contract is approved and has no
     payments beyond the reservation; calls the repair endpoint.
   - The schedule rows keep their receipt view; uploading stays on the
     customer portal, since the admin records the bank's payment directly
     with the apply-payment action.

## Risks / Trade-offs

- [Old drafts stored before this change carry `downPayment: "0"` for bank] →
  the restore path clamps bank amounts onto the derived bounds before the
  user can continue.
- [The repair action can confuse admins if shown for contracts that already
  have a schedule] → the action only renders for approved contracts without
  payments and the API is idempotent.
- [Bank previews never enable inside the wizard] → the local plan is the
  single source shown at reservation time; the API preview remains used for
  cash and direct.

## Migration Plan

1. Ship after (or with) the API change; the wizard must not send a bank prima
   the API would schedule differently.
2. No data migration; drafts are clamped on restore.
3. Rollback: revert the frontends; the API tolerates both payloads.

## Amendment (final product decision): cash mirrors bank with a months selector

After the sections above were written, the product decided that cash now
behaves exactly like bank in the reservation wizard:

- **Cash declares a prima.** The type switch seeds
  `downPayment = minPrimaAmount` for bank *and* cash (the `"0"` seeding is
  gone), the reserve follows the declared prima (50%–100%), and validation
  applies the same prima window and reserve-vs-prima rules to cash. The
  payload submits the chosen `down_payment` for cash too.
- **No free date.** The cash free-date input is replaced by a months
  `<select>` inside `limits.cashMonths = { minimum, maximum }` from the new
  settings `cash_payment_due_months_min` (default 1) and
  `cash_payment_due_months_max` (default 12). The draft stores
  `cashPaymentMonths` (not the date); old drafts that only carry a
  `maxPaymentDate` fall back to the minimum. The wizard derives
  `maxPaymentDate = today + months` for the payload, the preview
  (`financing_type=cash` now sends `down_payment` + `max_payment_date`) and
  the plan rows.
- **Plan shape.** `buildBalancePlan` now renders reservation + prima balance +
  one `full` payment of `price − prima` for both bank and cash; only the
  balance date differs (bank: coordinated with the bank; cash: the derived
  date). The rail shows the prima row for cash like bank.
- The seller can only pick months inside the configured range; the API
  validates the settings window as 1–36 months with min ≤ max
  (`PUT /api/v1/settings`).

## Amendment (final product decision): cash due window is a single setting

The months-selector version above was superseded before release. The product
decided the cash due date must not be chosen by the seller:

- **One setting.** `cash_payment_due_months` (single integer, default 6, valid
  1–100) replaces `cash_payment_due_months_min`/`_max`. The Finance section
  shows one numeric field, "Vencimiento del pago de contado (meses)", and
  saves only that key; `bank_payment_due_months` is untouched.
- **Derived date.** The wizard accepts `cashPaymentDueMonths` (default from
  `DEFAULT_GENERAL_SETTINGS`) and computes
  `maxPaymentDate = today + months` for the payload, the preview and the plan
  rows. There is no selector and the draft no longer stores
  `cashPaymentMonths`; old drafts that only carry a `maxPaymentDate` fall back
  to the configured value.
- **Static hint.** The financing step keeps the reserve + prima sliders and
  shows a static hint ("Vence el {date}") explaining that the deployment
  configures the date.
- The API accepts `cash_payment_due_months` between 1 and 100 months and no
  longer exposes the min/max pair.

## Open Questions

- None.
