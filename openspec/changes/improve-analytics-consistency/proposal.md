## Why

The Analytics page mixes two different kinds of statistics — aggregates over a
period and point-in-time snapshots — in one undifferentiated grid, keeps a
second year/project picker inside the trend chart that contradicts the page
filter, compares everything only against the previous month, and shows a
redundant "monthly performance" chart that repeats the trend with the wrong
data. Design proposal `07b - Análisis · Propuesta` (frame `E4TAJ`) reclassifies
every surface so each number answers exactly one question with an explicit
scope.

## What Changes

- The header owns **one period model**: a range control (Mes / Trimestre / Año /
  rango custom, default "Este año") plus the project filter. No card keeps its
  own year or month selector. **BREAKING** for the current month-stepper UX.
- The page groups into two sections: **EN EL PERIODO** (KPIs, income trend,
  sellers, income composition, growth by project) and **HOY** (availability,
  mora) — snapshots carry a `Hoy` marker and ignore the range.
- KPIs become: `Ingresos cobrados`, `Contratos firmados`, `Ticket promedio`,
  `Conversión a contrato` (contracts signed ÷ reservations sent in range).
  Occupancy leaves the KPI row (it is a snapshot). **BREAKING** for the current
  4-KPI set.
- **Comparison is always on**: every period KPI shows its delta against the
  same range of the previous year (never a fabricated percentage when the
  previous range has no data). Growth rows have no neutral state: projects
  without previous-year data count as `0%` and show `+0.0%`.
- `Ingresos cobrados` trend becomes a line/area chart (real vs. projection,
  compact axis ticks `0–200M`) honoring the header project filter; its internal
  project/year pickers are removed.
- New `Composición de los ingresos` card (prima / cuotas / intereses de mora /
  otros, amounts + shares + insight line) replaces `MonthlyPerformance`, which
  is removed.
- `Ventas por vendedor` (monto contratado, not collected) shows the **top 10
  sellers by amount** plus a muted `Otros N vendedores` column, a local
  month-drill-down select scoped to that chart only, and `Ver todos →` to a new
  full ranking page `/analytics/sellers`.
- Availability becomes **per project** (`AvailabilityByProject`: top projects +
  muted `Otros N proyectos` aggregate + global occupancy in the card header),
  replacing the global doughnut ring on this page.
- The mora card becomes a wide panel with aging buckets (30 / 60 / 90+ días:
  amount, installments, share, delta vs. previous month) and links to
  `/payments?status=overdue`.
- `Crecimiento por proyecto` lists the nine highest-growth projects (missing
  previous-year data counted as `0%`) ordered from highest to lowest growth,
  plus a weighted `Otros N proyectos` row and `Ver todos →` to a new page
  `/analytics/growth`.
- The closing insight is cross-card (growth × inventory) instead of repeating
  the mora banner.
- Money formatting uses the **system currency** from admin general settings
  (`default_currency` via `formatSettings`) through the shared `formatCurrency`
  with a new `compact` option (`L 1.99M`); the page-local formatter that
  hardcodes USD and string-replaces `$` is removed.
- Dead client-side calculations are removed: month-over-month lookup inside
  `revenue_trend`, the doughnut chart options, the duplicated trend fetch, and
  the overdue fallback chain.

## Capabilities

### New Capabilities

- `analytics-rankings`: full-ranking pages `/analytics/sellers` (all sellers by
  contracted amount in the selected range) and `/analytics/growth` (all
  projects by growth vs. previous year), admin-only, reachable from the
  Analytics cards.

### Modified Capabilities

- `analytics`: one period model in the header; period vs. snapshot grouping;
  new KPI set with always-on previous-year comparison; income composition,
  per-project availability, seller top-10 + Others, mora aging buckets,
  capped growth list, cross-card insight; system-currency compact formatting;
  removal of the monthly-performance surface and per-card pickers.

## Impact

- `src/features/analytics/` (page, api.js, all chart components),
  `src/shared/utils/formatters.js` (compact option), `src/routes.jsx` (two new
  admin routes), `src/locales/en.json` / `es.json`, tests in
  `src/features/analytics/`.
- **Backend (FinteraAPI, separate repo + own OpenSpec change)**:
  `GET /analytics/overview` gains `reservations_count` and an `income_mix`
  breakdown for the range; `GET /analytics/distribution` gains a per-project
  breakdown; `GET /analytics/sellers` accepts `start_date/end_date` and returns
  `total_amount` (contracted) + `approved_contracts`; `GET /payments/stats`
  gains `overdue.aging` (30/60/90+ buckets) and the previous-month overdue
  delta. The frontend degrades gracefully when fields are absent.
- Design doc `documentation/design/implementation-map.md` §07 is the reference;
  frame `07` is superseded by `07b` once approved.
