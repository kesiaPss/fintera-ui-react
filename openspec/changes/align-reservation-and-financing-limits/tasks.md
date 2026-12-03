## 1. Backend contract (FinteraAPI)

- [x] 1.1 Create the companion OpenSpec change in `/Users/sergioperalta/Documents/Source/FinteraAPI/openspec` covering the reservation-pricing rule, the new settings keys and the validation codes; verify with `openspec validate` in that repo.
- [x] 1.2 Add `down_payment_min_percent` (20), `down_payment_max_percent` (80), `payment_term_min` (3), `payment_term_max` (24) and `reservation_min_percent` (50) to `general_settings` with a golang-migrate migration, model/patch/response/policy plumbing, and `PUT /settings` range validation; verify with Go tests for defaults, round-trip and rejected ranges.
- [x] 1.3 Make the payment schedule apply the reservation to the prima: the `down_payment` row is `prima − reserva` (omitted when ≤ 0) and installments amortize `precio − prima`; leave bank/cash untouched; verify with schedule tests asserting the totals reconcile to the lot price.
- [x] 1.4 Add `ValidateContractPricing` and call it from `ContractService.Create` (covers the guest and the seller/admin endpoint) and from the contract `PATCH` handler; return `400` with codes `DOWN_PAYMENT_BELOW_MINIMUM`, `DOWN_PAYMENT_ABOVE_MAXIMUM`, `RESERVE_BELOW_MINIMUM_PERCENT`, `RESERVE_ABOVE_DOWN_PAYMENT`, `PAYMENT_TERM_OUT_OF_RANGE` plus the numeric limits; verify with handler tests for each code and for an update that stays inside the limits.
- [x] 1.5 Stop applying the legacy absolute `reservation_min_amount` to contracts that carry a prima (direct financing); keep it as the floor for bank/cash; verify with tests for both modalities.
- [x] 1.6 Recompute the financed amount as `precio − prima` in the balance report, the contract PDF and the customer record PDF, and label the prima line so the advance is explicit; update the affected expectations; verify with `go test ./...`.

## 2. Reservation and schedule math (FinteraUI)

- [x] 2.1 Declare the five new keys in `src/contexts/generalSettings.js` with their defaults and numeric normalization; verify with context tests for defaults, coercion and an API payload missing the keys.
- [x] 2.2 Rework `reserveRules.js` so the reservation minimum is `reservation_min_percent` of the prima (new `minimumReserveAmount` helper) and the reservation cannot exceed the prima; verify with unit tests for the boundaries and for bank/cash (no prima).
- [x] 2.3 Apply the canonical formulas in `ReserveWizard.jsx` (financed = price − prima, prima balance = prima − reserva, monthly over the corrected base), clamp the prima to the configured percentage range and the term to the configured month range, and show the limits in the hints and inline errors; verify with wizard tests for the summary numbers, blur clamping and blocked submission.
- [x] 2.4 Pass the configured limits from `reserve/index.jsx` into the wizard instead of the absolute `reservation_min_amount`, and express the payment-instructions preview as a percentage of the prima; verify with the existing page tests.
- [x] 2.5 Correct the contract-side displays (`PaymentScheduleModal`, `PaymentSummary`, contract detail) to the same rule and surface the prima balance; verify with component tests for direct, bank and cash contracts.

## 3. Settings reorganization (FinteraUI)

- [x] 3.1 Create `FinanceSettingsForm` with currency, prima min/max %, reservation min %, term min/max, hold hours and the three due windows, keeping the existing cross-validation that the prima window is never shorter than the reservation window; verify with tests for load, partial save payload and each range error.
- [x] 3.2 Slim `GeneralSettingsForm` to the support channels and `RegionalSettingsForm` to locale and timezone; update their tests.
- [x] 3.3 Add `/settings/finance` and `/settings/notifications` routes with pages, and extend the settings navigation with the Finanzas and Notificaciones entries; verify with the router and navigation tests.
- [x] 3.4 Add the `branding.finance.*` and `settings.admin.finance|notifications` keys to `src/locales/en.json` and `es.json` and the reservation/prima copy in `reservations.*`; verify en/es key parity.
- [x] 3.5 Update `documentation/features/branding-settings.md` with the new routes, the settings contract and the canonical formula.

## 4. Customer portal (FinteraWeb)

- [x] 4.1 Consume the new settings from `GET /api/v1/settings` and derive the prima range, term range and reservation minimum from them instead of hardcoding 5,000 / 10–80% / 3–24; verify with settings-store tests including the fallback when the endpoint is unavailable.
- [x] 4.2 Fix the contradictory draft default (`payment_term: 84` against a 3–24 clamp) and clamp restored drafts onto the configured ranges; verify with wizard-context tests.
- [x] 4.3 Align the marketing surfaces (explorer lot sheet) with the same derived minimum so the portal never advertises a reservation the wizard will reject; verify with page tests.
- [x] 4.4 Document the consumed policy in `AGENTS.md`, `ARCHITECTURE.md` and `README.md`, and extend `openspec/changes/add-deployment-settings-consumption` with the financing-range requirements; verify with `openspec validate` in that repo.

## 5. Verification

- [x] 5.1 `go build ./... && go test -count=1 ./...` in FinteraAPI.
- [ ] 5.2 Create a direct-financing contract against the API and confirm the generated schedule: reservation row, prima row of `prima − reserva`, installments summing to `precio − prima`, and the total equal to the lot price.
- [ ] 5.3 `npm run verify` in FinteraUI after rebasing on the merged backend branch, and `npm run lint && npm run test && npm run build` in FinteraWeb.
- [ ] 5.4 Walk the admin settings menus (General, Finanzas, Notificaciones) in both locales and confirm the reservation wizard reflects a changed prima percentage without a redeploy.
- [ ] 5.5 Confirm the balance report and the contract PDF show `precio − prima` as the financed amount.
