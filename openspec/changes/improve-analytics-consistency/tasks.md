## 1. Backend contract (FinteraAPI)

- [x] 1.1 Create the companion OpenSpec change in `/Users/sergioperalta/Documents/Source/FinteraAPI/openspec` covering the analytics additions below (proposal + spec deltas for analytics metrics, payments stats aging, cache-refresh removal); verify with `openspec validate` in that repo.
- [x] 1.2 Add `reservations_count` (contracts with a `payment_type='reservation'` payment created in the window) and `income_mix` (`down_payment`, `installments`, `late_interest`, `other` sums over `paid_amount` by type, interest excluded from its base type so the mix equals `total_revenue`) to `GET /analytics/overview`; verify with Go handler/service tests for a fixture window.
- [x] 1.3 Expose per-project lot distribution on `GET /analytics/distribution` as `projects: [{project_id, project_name, available, reserved, financed, fully_paid, total}]` reusing `GetProjectLotDistributions`; verify with a repository test comparing to the global counts (they must reconcile).
- [x] 1.4 Add `overdue.aging` (`days_30`/`days_60`/`days_90_plus` with amount, installments, clients; capital basis summing to `total_overdue`), `overdue.previous_month_total` and `overdue.top_clients {count, share}` to `GET /payments/stats` reusing `overdueBucketForDays` boundaries; verify with tests and by checking bucket sums equal `total_overdue` on a fixture.
- [x] 1.5 Redefine `GET /analytics/performance`: honor `start_date/end_date`, `growth_percentage` = contracted amount in window vs same window one year back, drop `weekly_performance`; verify with tests covering missing previous-year window (neutral, not 100%) and update the cache-refresh path or remove it per 1.6.
- [x] 1.6 Remove the `analytics_cache_refresh` job and the `weekly_performance` computation after grepping all API consumers (FinteraUI, FinteraWeb) for unfiltered analytics calls; if a consumer of unfiltered cached payloads remains, keep the job scoped to overview+distribution and record that in the backend change; verify by job registry absence in `scheduleJobs` and a green backend test suite.

## 2. Formatting foundation (FinteraUI)

- [x] 2.1 Add `compact` support to `formatCurrency` in `src/shared/utils/formatters.js` (Intl compact notation, currency prefix from `getDefaultCurrency()`, no `$` replacement) with unit tests (`L 1.99M`, `200M`, null/zero handling).
- [x] 2.2 Switch `src/features/analytics/pages/index.jsx` to the shared `formatCurrency`, deleting the local USD/`replace("$")` version and all `currency_symbol` reads; verify by rendering tests asserting the configured currency symbol.

## 3. Period model and page structure (FinteraUI)

- [x] 3.1 Create `useAnalyticsPeriod` hook (modes `month|quarter|year|custom`, default `year` = Jan 1→today, derived `prevStart/prevEnd` shifted one year, labels like `Ene–Nov 2026`) with unit tests for each mode and for the previous-year derivation.
- [x] 3.2 Build `PeriodSelect` (shared `Select` + `Dialog` custom range) and `SectionHeading` components; replace the month stepper in the header; verify `ProjectSelect` + `PeriodSelect` + `ExportDropdown` all consume the same derived range (export filenames/test).
- [x] 3.3 Rework the page fetch orchestration: single `Promise.allSettled` with overview×2 (current + previous-year, current call also passing `year` for the trend), distribution, performance, sellers, payments/stats; per-card skeletons replacing the full-page blur overlay; remove `fetchTrendData`, `trendProjectId`, `selectedYear`, the `revenue_trend` previous-month lookup and the overdue fallback chain; verify with a page test asserting exactly one request set per range change and neutral cards when a promise rejects.
- [x] 3.4 Implement the `EN EL PERIODO` / `HOY` section layout per design D3, with the comparison-basis line (`comparado con <prev range>`) and `Hoy · <fecha>` markers on snapshots; verify snapshots do not refetch on range change (test with fetch counters).

## 4. KPIs and cards (FinteraUI)

- [x] 4.1 Rebuild `StatsGrid` KPIs: Ingresos cobrados, Contratos firmados, Ticket promedio, Conversión a contrato — each with previous-year delta computed from the overview pair, conversion delta in points, neutral "sin datos del periodo anterior" when the previous value is missing/zero, and the reservations caption; occupancy KPI removed; verify with tests for each delta and guard case.
- [x] 4.2 Convert `RevenueTrendChart` to line/area (solid brand line + gradient fill for real, dashed grey hollow points for projected), remove its internal project/year pickers, compact y-axis ticks, effective-range subtitle; update its tests; verify visually against frame `E4TAJ`.
- [x] 4.3 Add `IncomeMixCard` (100% stacked bar via divs, amount + share per category, insight line, neutral state when `income_mix` absent) and mount it in place of `MonthlyPerformance`; delete `MonthlyPerformance`; verify with tests including the absent-field fallback.
- [x] 4.4 Rework `SellerPerformance`: top 10 by contracted amount + muted `Otros N vendedores` column after a divider (sums rest), `Ver todos →` link to `/analytics/sellers`, local month `Select` scoped to the card (refetch sellers for that month only, subtitle `filtro propio de esta gráfica`), top-3 cards kept; verify with tests: ≤10 sellers → no Otros column, month select does not change global range.
- [x] 4.5 Replace `DistributionChart` with `AvailabilityByProject` (3 largest projects + muted `Otros N proyectos` row, segmented bars, header `Hoy · N% vendido`, follows project filter only, ignores range); delete `DistributionChart` and `doughnutOptions`; verify reconciliation test (project rows sum to global counts) and no-refetch-on-range-change test.
- [x] 4.6 Rework `MoraCard` into the aging panel: buckets 30/60/90+ (amount, installments, share), MoM delta from `overdue.previous_month_total`, the 90+ delta from each bucket's `previous_amount`, top-clients concentration line, `Ver cobros →` link; fall back to current totals layout when `aging` absent; verify with tests for both payload shapes, bucket-sum reconciliation and the omitted 90+ clause when the field is missing.
- [x] 4.7 Rework `GrowthByProject`: nine highest-growth projects ordered from highest to lowest (missing previous-year data counted as `0%` and shown as `+0.0%`), weighted `Otros N proyectos` row last on the same % axis, `Ver todos →` to `/analytics/growth`; verify with tests.
- [x] 4.8 Add `ClosingInsight`: growth × inventory cross read (highest-growth project with few remaining lots) with `Ver proyecto →` link; fallback to the existing overdue banner insight when inputs missing; remove the duplicated overdue banner when the mora panel already states it; verify with tests for both branches.

## 5. Ranking pages and routes (FinteraUI)

- [x] 5.1 Add lazy routes `/analytics/sellers` and `/analytics/growth` under `AdminRoute` in `src/routes.jsx`; verify sidebar "Análisis" stays active on both (prefix match) and non-admin access is blocked (route tests).
- [x] 5.2 Build `features/analytics/pages/sellers/index.jsx`: `PeriodSelect` + `ProjectSelect`, full seller list sorted by contracted amount (rank, name, amount, approved contracts) using `Table`, empty state; verify with a test rendering the mocked full list.
- [x] 5.3 Build `features/analytics/pages/growth/index.jsx`: same filters, all projects sorted by growth vs previous year with `+0.0%` rows (sorted as zero) when history is missing; verify with a test.

## 6. i18n, docs, and verification (FinteraUI)

- [x] 6.1 Add/refresh `analytics.*` keys in `src/locales/en.json` and `es.json` for sections, KPIs, conversion caption, buckets, composition categories, ranking pages and neutral no-data messages; verify no untranslated literals remain on the page (lint/test grep for hardcoded strings).
- [x] 6.2 Update `documentation/design/implementation-map.md` §07 to mark `07b` as the implemented reference (fold the proposal bullets into the base description, note the removed ring/monthly surfaces, the top-10 rule and the backend contract) and `documentation/features/` analytics doc if present; verify doc references match shipped behavior.
- [x] 6.3 Run `npm run verify` in FinteraUI and the backend test suite in FinteraAPI; fix fallout; verify both are green and the analytics page loads against a backend without the new fields (neutral states, no console errors).

## 7. Growth card refinement (post-implementation)

- [x] 7.1 Show `+0.0%` in muted style (instead of the neutral no-comparison message) for growth rows without previous-year data on both `/analytics` and `/analytics/growth`, keeping the KPI cards' neutral message.
- [x] 7.2 Raise the card cap from four to nine projects and order every row from highest to lowest displayed growth (missing history counts as `0%`, tie-break by current amount, aggregate row last).
- [x] 7.3 Update the delta specs/proposal wording and the card/ranking tests; verify with `npm run verify`.

