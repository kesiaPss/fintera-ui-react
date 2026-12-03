## Context

The Analytics page today keeps two period models (header month-stepper + a
year/project picker inside the trend card), compares only against the previous
month, and renders a "monthly performance" bar chart that actually shows
per-project occupancy. Design proposal `07b` (frame `E4TAJ`, documented in
`documentation/design/implementation-map.md` §07) reclassifies every surface.
See proposal.md for motivation; specs/ for the behavior contract.

Backend facts that shape the design (FinteraAPI, Go/GORM):

- `GET /analytics/overview` accepts `start_date/end_date/project_id/year`;
  `revenue_trend` entries are `{label, real, projected}` with English month
  labels; `previous_*` fields compare the immediately-preceding window of the
  same length, **not** the previous year; `currency_symbol` is hardcoded `"L"`.
- `GET /analytics/sellers` already returns contracted amount
  (`total_sales = SUM(contracts.amount)`) and approved-in-range contracts
  (`active_contracts`) honoring `start_date/end_date` — semantics match `07b`
  as-is.
- `GET /analytics/performance` ignores dates and its `growth_percentage` is
  sold-lots/total-lots occupancy; `weekly_performance` is consumed only by the
  surface being deleted.
- Lot distribution per project already exists as a batch query
  (`GetProjectLotDistributions`) used by the cache-refresh job but not exposed
  by the endpoint.
- Overdue aging buckets (1-30/31-60/61-90/90+) exist only in the overdue
  export (`overdueBucketForDays`), not in any JSON endpoint.
- A background job (`analytics_cache_refresh`, every 15 min) pre-computes
  unfiltered overview/distribution/performance into `analytics_cache`;
  requests **with** date filters bypass the cache entirely.
- Reservations are contracts with a `payment_type='reservation'` payment;
  collected money carries `payment_type` (`reservation|down_payment|installment|full|advance|capital_repayment`) and paid late interest sits in
  `payments.interest_amount` / ledger `entry_type='interest'`.

## Goals / Non-Goals

**Goals:**
- One period model in the header; every surface declares whether it is a
  period aggregate or a snapshot (specs/analytics).
- Previous-year comparison computed from data, never fabricated (spec:
  "Comparison deltas are guarded").
- Remove dead computation on both sides: the duplicated trend fetch, the
  monthly-performance surface, `weekly_performance`, and the unfiltered
  cache-refresh job once nothing reads its output.
- Money formatting flows from the admin-configured `default_currency`, not
  from the API's hardcoded `currency_symbol`.

**Non-Goals:**
- No new chart library, no URL-persisted filters, no per-user saved views.
- No first-party visit analytics (PostHog owns that).
- No change to the export reports themselves (only the range they receive).
- Not reworking seller attribution or contract status semantics.

## Decisions

### D1. Two overview calls, client-side previous-year deltas
The page fetches `overview` twice per (range, project): current range and the
same range shifted one year back; all KPI deltas are computed client-side
from the pair. *Alternative:* a `previous_year_*` block in the API — rejected:
it doubles the service's window arithmetic for one consumer, while the pair of
calls reuses the exact same code path and is trivially testable. The two calls
share one `Promise.allSettled` with the other surfaces; each card renders its
own skeleton instead of the current full-page blur.

The trend needs Jan–Dec of the current year: pass `year` alongside
`start_date/end_date` on the current-range call — `revenue_trend` is
year-scoped by that param while KPI fields honor the date window — so no
third call and no dedicated trend fetch.

### D2. `useAnalyticsPeriod` owns the range model
A hook returns `{ start, end, prevStart, prevEnd, mode, setMode, label,
prevLabel }` for modes `month | quarter | year | custom`, defaulting to
`year` (Jan 1 → today, "Este año"). The header renders a `PeriodSelect`
(shared `Select` + `Dialog` for custom range) and `ProjectSelect`; export and
all fetches consume the same derived dates. Chosen over URL state to keep this
change scoped; a follow-up can mirror the period into query params without
behavior change.

### D3. Section split, snapshot handling
`EN EL PERIODO`: KPIs → `Ingresos cobrados` trend (full width) → `Ventas por
vendedor` (full width) → `Composición de los ingresos` + `Crecimiento por
proyecto` → closing insight. `HOY`: `Disponibilidad por proyecto` + `Mora
acumulada` side by side at equal widths, aligned with the income/growth row.
Snapshots (`distribution`,
`payments/stats`) are fetched once, ignore the range, follow only the project
filter, and carry the `Hoy · <fecha>` marker.

### D4. KPI set and conversion
`Ingresos cobrados` (total_revenue), `Contratos firmados` (active_contracts),
`Ticket promedio` (average_payment), `Conversión a contrato`
(= active_contracts ÷ reservations_count, delta in percentage points). The
API must add `reservations_count` to overview (count of contracts with a
reservation payment created in the window). When `reservations_count` is
missing or zero → neutral state, never a division by zero or `100%`.

### D5. New/changed backend surfaces (FinteraAPI — companion change)
All additions are **backward compatible** except `performance`:

- `overview` + `reservations_count` + `income_mix: {down_payment,
  installments, late_interest, other}` (sums over `paid_amount` by
  `payment_type` in the window; `late_interest` = paid `interest_amount`,
  removed from its base type to keep the mix summing to `total_revenue`).
- `distribution` + `projects: [{project_id, project_name, available,
  reserved, financed, fully_paid, total}]` (expose the existing batch query).
- `payments/stats` + `overdue.aging: {days_30, days_60, days_90_plus}`
  (amount/installments/clients, capital basis so buckets sum to
  `total_overdue`) + `overdue.previous_month_total` for the MoM delta +
  `overdue.top_clients: {count, share}` (top-3 concentration). Bucket
  boundaries reuse `overdueBucketForDays` so export and card never disagree.
- `performance` redefined: honors `start_date/end_date`,
  `growth_percentage` = contracted amount in window vs same window one year
  back; `weekly_performance` **removed** (dead). Only consumer is
  `GrowthByProject`, which is redesigned in the same breath.
- `sellers`: no change.
- Frontend api.js drops nothing; `getPerformance` params gain dates.

### D6. Remove the unfiltered cache-refresh job (backend)
After this change every UI call sends date filters, which bypass
`analytics_cache`; the 15-min `analytics_cache_refresh` would pre-warm only
data no UI consumer requests. Decision: delete the job (and the
`weekly_performance` computation it pays for). On-demand caching for
unfiltered API clients stays as-is. *Alternative:* keep the job — rejected:
it is exactly the idle CPU work the user asked to hunt. Verification task:
grep other consumers (FinteraWeb portal) before merging; if one appears, keep
the job scoped to overview+distribution only.

### D7. Formatting: system currency + compact option
Extend `src/shared/utils/formatters.js`:
`formatCurrency(value, { currency, locale, compact })` — default currency
from `getDefaultCurrency()` (admin `default_currency`), `compact: true`
produces `L 1.99M` via Intl compact notation; never string-replace `$`.
Analytics page deletes its local `formatCurrency`/`currency_symbol` usage.
Chart axis ticks and card micro-copy use compact; KPI values stay full.

### D8. Component inventory (src/features/analytics/components/)
- `PeriodSelect` (new), `SectionHeading` (new), `ChartCard` (new: title +
  subtitle + aria-label + `ChartDataTable` slot — formalizes what each card
  hand-rolls today).
- `RevenueTrendChart` → line/area (solid brand line + gradient for real,
  dashed grey hollow points for projected), no internal pickers, compact
  ticks, `localizeMonth` kept.
- `SellerPerformance` → top 10 by amount + muted `Otros N vendedores` column
  after a divider + `Ver todos →` + local month `Select` (label
  "filtro propio de esta gráfica"); subtitle states the top-10 rule.
- `IncomeMixCard` (new): 100% stacked bar (plain divs, no Chart.js needed) +
  amounts/shares + insight line; neutral state when `income_mix` absent.
- `AvailabilityByProject` (new): 3 largest projects + `Otros N proyectos`
  muted row + segmented bars + header occupancy; replaces `DistributionChart`
  on this page (component removed — its only other consumer is none).
- `MoraCard` → aging panel (buckets, shares, MoM delta, concentration,
  `Ver cobros →`); falls back to today's totals when `aging` absent.
- `GrowthByProject` → top 4 + weighted `Otros` row + `Ver todos →`.
- `ClosingInsight` (new): pairs growth × remaining inventory, else falls
  back to the current overdue banner insight; one line, one number, one link.
- Removed: `MonthlyPerformance`, `DistributionChart`, doughnut options, the
  second trend fetch, the `revenue_trend` previous-month lookup, the overdue
  fallback chain.

### D9. Ranking pages
`/analytics/sellers` and `/analytics/growth` (new lazy pages under
`AdminRoute` in `src/routes.jsx`, siblings of `/analytics` — the sidebar's
prefix match keeps "Análisis" active). Both reuse `PeriodSelect` +
`ProjectSelect` + `Table` + `Pagination`-free simple sort (rankings are
small); sellers page renders the full `analytics/sellers` list sorted by
amount; growth page the full `performance` list. Deep links from the cards
carry nothing — pages default to "Este año" (assumption recorded; cards'
local month filter is intentionally not propagated).

## Risks / Trade-offs

- [Backend fields absent at deploy time] → every new consumer guards:
  conversion/income-mix/aging/per-project render neutral states and the page
  keeps working with old payloads (spec'd).
- [Two overview calls double unfiltered query cost] → mitigated: both carry
  date filters and the repo queries are window-bounded and indexed; sections
  render progressively via per-card skeletons.
- [`performance` redefinition breaks any other consumer] → grep shows only
  `GrowthByProject`; deploy backend before frontend switch, or ship frontend
  with a feature-safe fallback that shows the old occupancy until the new
  field shape arrives (chosen: frontend tolerates both shapes by checking
  for date-honored values — simpler: deploy order backend→frontend).
- [Top-10 + Otros hides long-tail sellers from the chart] → `Ver todos →`
  page is the complete list; subtitle states the rule.
- [Deleting the refresh job regresses first-paint for unfiltered API clients]
  → on-demand cache still fills within 15-min TTL semantics; acceptable, and
  no UI client sends unfiltered calls after this change.

## Migration Plan

1. Backend change (FinteraAPI openspec): additive fields first
   (`reservations_count`, `income_mix`, `projects`, `overdue.aging`), then
   `performance` redefinition + `weekly_performance` removal + job removal.
2. Frontend change (this repo): formatters → period hook/header → sections →
   cards → ranking pages → cleanup → i18n → tests → `npm run verify`.
3. Rollback: frontend tolerates missing fields (neutral states), so the
   frontend can ship before or after the backend; the `performance` semantic
   switch is the only hard dependency — backend deploys first.

## Open Questions

- Should the ranking pages inherit the Analytics header range via URL
  (`?start=&end=`)? Deferred; does not affect specs or task breakdown.
