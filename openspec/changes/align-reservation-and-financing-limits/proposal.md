## Why

The reservation amount is an advance applied to the down payment, so the financed
amount must be `lot price − down payment`. The customer-facing portal
(`StepFinancing.jsx` in FinteraWeb) shows exactly this, but FinteraUI and the API
subtract the reservation twice (`precio − (reserva + prima)` and a `down_payment`
schedule row for the full prima). The same contract therefore produces different
numbers depending on who created the reservation, and reports show a financed
amount the customer never agreed to.

Reservation and financing limits are also inconsistent: the portal hardcodes
`RESERVE_AMOUNT = 5000`, prima 10–80% of price and a 3–24 month term, while the
platform exposes only an absolute `reservation_min_amount`. The business wants
these limits to be global configuration: a reservation minimum expressed as a
percentage of the prima, a prima range as a percentage of the price, and a min/max
number of installments, applied everywhere a lot can be reserved.

## What Changes

- Canonical financing rule (single source of truth, enforced by the API):
  `saldo de prima = prima − reserva`, `monto financiado = precio − prima`,
  `cuota = monto financiado / plazo`. **BREAKING** for the current
  `precio − (reserva + prima)` display and schedule math.
- Payment schedule for direct financing: the `down_payment` row becomes
  `prima − reserva` (omitted when ≤ 0) and installments amortize
  `precio − prima`. Bank/cash schedules keep their current shape.
- New global settings (same singleton `general_settings`):
  `down_payment_min_percent` (20), `down_payment_max_percent` (80),
  `payment_term_min` (3), `payment_term_max` (24), `reservation_min_percent` (50,
  % of the prima). `reservation_min_amount` is deprecated as an absolute minimum.
- Reservation validation on contract **create and update**: prima within the
  configured percentage range of the lot price, reserva ≥ configured % of prima,
  reserva ≤ prima, plazo within the configured range. Today `PATCH` validates no
  reservation minimum at all.
- Reservation wizard, contract detail, payment-schedule modal and summary show
  the corrected figures and use the configured limits for their inputs and inline
  validation.
- Settings reorganization: a new **Finanzas** page owns currency, prima %,
  reserva %, plazo range, lot hold hours and payment due windows; **Notificaciones**
  becomes its own page; General keeps application name, support contacts, locale,
  timezone and legal details.
- Reports/PDF: financed amount follows the canonical rule and the reservation is
  presented as an advance on the prima.

## Capabilities

### New Capabilities

- `finance-limits`: global configuration of prima, reservation and installment
  ranges, and where those limits are enforced and displayed.

### Modified Capabilities

- `contracts`: reservation applies to the prima; the reservation wizard and
  contract views must compute the financed amount as `precio − prima` and validate
  against configured limits on create and update.
- `payments`: the generated payment schedule rows (`down_payment` = prima −
  reserva, installments over `precio − prima`).
- `settings`: navigation and page grouping (Finanzas, Notificaciones) and the
  relocated currency field.

## Impact

- **FinteraAPI**: `internal/models/general_settings.go`,
  `internal/handlers/contract_handler.go`, `internal/handlers/general_settings_handler.go`,
  `internal/services/payment_schedule_service.go`, `internal/services/report_service.go`,
  `internal/services/balance_pdf.go`, migrations for the new settings columns,
  Go tests. Companion change: `align-reservation-financing-limits` in
  `/Users/sergioperalta/Documents/Source/FinteraAPI/openspec`.
- **FinteraUI**: `src/features/projects/pages/reserve/*`,
  `src/features/contracts/components/PaymentSchedule*`, `src/features/contracts/pages/detail`,
  `src/contexts/generalSettings.js`, `src/features/settings/components/*`,
  `src/routes.jsx`, `src/locales/en.json`/`es.json`, tests.
- **FinteraWeb**: portal wizard consumes `GET /api/v1/settings` instead of
  hardcoded limits.
- Existing contracts keep their stored amounts; only newly created or updated
  contracts are validated, and schedules are generated with the new rule on
  approval.
