## ADDED Requirements

### Requirement: Period and snapshot grouping

The analytics page SHALL group its surfaces into a `EN EL PERIODO` section
(period aggregates) and a `HOY` section (point-in-time snapshots). Snapshot
surfaces SHALL carry a `Hoy` marker with the effective date, SHALL ignore the
selected range, and SHALL still honor the project filter.

#### Scenario: Snapshots ignore the range

- **WHEN** the user changes the selected range
- **THEN** the availability and mora surfaces keep their values and continue
  to show the `Hoy` marker while the period surfaces reload

#### Scenario: Period surfaces state their range

- **WHEN** a period surface renders
- **THEN** its subtitle or header states the effective range (e.g.
  `Ene–Nov 2026`)

### Requirement: Period KPIs

The analytics page SHALL show four KPIs for the selected range and project
filter: `Ingresos cobrados`, `Contratos firmados`, `Ticket promedio` and
`Conversión a contrato`. Conversion SHALL be contracts signed divided by
reservations sent in the same range, with the raw counts shown (e.g.
`21 de 27 reservas enviadas`). Occupancy and mora SHALL NOT appear as KPIs.

#### Scenario: KPIs follow the range

- **WHEN** the user selects the range `Trimestre` Q4
- **THEN** the four KPIs aggregate only Oct–Dec of the selected year for the
  selected project

#### Scenario: Conversion without reservations

- **WHEN** the range contains no reservations
- **THEN** the conversion KPI shows a neutral no-data state instead of a
  percentage or a division error

### Requirement: Always-on previous-year comparison

Every period KPI SHALL display its delta against the same range of the
previous year, and the section header SHALL state the comparison basis (e.g.
`comparado con Ene–Nov 2025`). There SHALL be no toggle to disable
comparison.

#### Scenario: Comparison basis shown

- **WHEN** the range is `Este año 2026`
- **THEN** each KPI delta reads `vs. Ene–Nov 2025` (the same range shifted
  one year back)

### Requirement: Income composition surface

The analytics page SHALL show a `Composición de los ingresos` card for the
selected range: a 100% stacked breakdown of collected money into prima
inicial, cuotas de financiamiento, intereses de mora and otros, each with
amount and share, plus a one-line insight. It SHALL NOT repeat the monthly
amounts shown by the income trend.

#### Scenario: Composition follows the range and filter

- **WHEN** the range or project filter changes
- **THEN** the composition re-aggregates for that range and project and its
  subtitle states the effective range

#### Scenario: Composition data unavailable

- **WHEN** the API does not return a composition breakdown
- **THEN** the card renders a neutral no-data state and the rest of the page
  is unaffected

### Requirement: Per-project availability snapshot

The analytics page SHALL show availability per project — each row with free
lot count and a segmented bar of disponible / reservado / vendido — listing
the largest projects and collapsing the remainder into a muted aggregate row
(`Otros N proyectos`), with global occupancy in the card header (e.g.
`Hoy · 40% vendido`). The row count SHALL NOT grow with the number of
projects, and the card SHALL offer `Ver todos →` to the sellers/growth
ranking pages only where applicable; availability SHALL replace the global
doughnut ring on this page.

#### Scenario: Many projects, fixed height

- **WHEN** the instance has more projects than the card lists
- **THEN** the extra projects appear only in the muted aggregate row and the
  card height does not change

### Requirement: Seller ranking surface

The `Ventas por vendedor` card SHALL chart the top 10 sellers by contracted
amount (not collected) inside the effective year of the range, plus one
muted `Otros N vendedores` column summing the rest, and SHALL state the rule
in its subtitle. It SHALL provide a local month select that narrows only
this chart and is labeled as a card-local filter, and `Ver todos →` linking
to the full sellers ranking.

#### Scenario: Local month filter is scoped

- **WHEN** the user selects a month inside the seller card
- **THEN** only that chart changes and the global range and all other
  surfaces are untouched

#### Scenario: Fewer than ten sellers

- **WHEN** the instance has eight sellers
- **THEN** all eight are charted and the `Otros` column is absent

### Requirement: Capped growth list

`Crecimiento por proyecto` SHALL list the nine projects with the highest
growth against the previous year — projects without previous-year data
counting as `0%` — ordered from highest to lowest growth, plus a muted
weighted `Otros N proyectos` row placed last, and `Ver todos →` SHALL link to
the full growth ranking.

#### Scenario: Aggregate row uses the same scale

- **WHEN** the aggregate row renders
- **THEN** it is measured on the same percentage axis as the named rows

#### Scenario: Unified growth order

- **WHEN** the projects mix positive growth, projects without previous-year
  data and negative growth
- **THEN** the card lists them by displayed growth from highest to lowest,
  with `+0.0%` rows between the positive and the negative ones
- **AND** projects without previous-year data tie-break by current amount

### Requirement: Cross-card closing insight

The page SHALL end with one computed insight that combines at least two
surfaces (e.g. growth with remaining inventory) and one action link. It
SHALL NOT repeat the mora card content.

#### Scenario: Mora-free insight

- **WHEN** the closing insight renders
- **THEN** its subject is not the overdue amount already shown by the mora
  panel

### Requirement: System currency and compact numbers

Money values SHALL be formatted with the currency configured in admin
general settings (`default_currency`), never a hardcoded one. Axis ticks and
chart labels SHALL use compact abbreviations (e.g. `L 1.99M`, `200M`) while
KPI values keep the full grouped amount.

#### Scenario: Currency from settings

- **WHEN** the admin sets the currency to `GTQ`
- **THEN** analytics money values render with the `Q` symbol without any
  string replacement of another symbol

## MODIFIED Requirements

### Requirement: Analytics overview

The analytics page SHALL show, for the selected range and project filter:
period KPIs, the collected-income trend (real vs. projection), seller
performance, income composition and growth by project in the `EN EL
PERIODO` section, and per-project availability and overdue (mora) snapshots
in the `HOY` section. The page SHALL NOT render a monthly-performance
surface duplicating the income trend.

#### Scenario: Load analytics

- **WHEN** an authenticated admin opens `/analytics`
- **THEN** the page renders the period and snapshot sections with their
  surfaces for the default range

### Requirement: Filtering and export

The analytics page SHALL own a single period model in its header: one range
control (Mes / Trimestre / Año / custom range, defaulting to the current
year up to today) plus the project filter, and SHALL let the user download
each financial report (operations, commissions, revenue flow and overdue
payments) in CSV, Excel (XLSX) and PDF for the selected range. No surface
except the seller card's local month select SHALL keep its own period or
project picker.

#### Scenario: Export data

- **WHEN** the user chooses a report and a format
- **THEN** that report is downloaded in the selected format for the
  selected range

#### Scenario: Export formats are visible

- **WHEN** the export menu is open
- **THEN** every report shows the three available formats (CSV, Excel and
  PDF) as explicit download actions

#### Scenario: Overdue snapshot

- **WHEN** the user downloads the overdue payments report
- **THEN** no date range is required because the report is a point-in-time
  snapshot

#### Scenario: No per-card pickers

- **WHEN** the income trend card renders
- **THEN** it has no project or year selector of its own and follows the
  header range and project filter

### Requirement: Comparison deltas are guarded

The period KPI surfaces SHALL NOT show a fabricated percentage when the
compared period (the same range one year earlier) has no data, and SHALL show
a neutral message instead. The growth surfaces SHALL show `+0.0%` for
projects without previous-year data instead of the neutral message.

#### Scenario: No previous period

- **WHEN** the previous-year range has no data for a KPI
- **THEN** the comparison shows a neutral "sin datos del periodo anterior"
  message instead of a percentage

#### Scenario: Growth without previous period

- **WHEN** a project has no data in the comparison range
- **THEN** its growth row shows `+0.0%` in a muted style

### Requirement: Overdue summary links to payments

The analytics page SHALL surface a mora panel that breaks the overdue
balance into aging buckets — 30 days, 60 days, 90+ days — each with amount,
installment count and share of the total, plus the month-over-month delta
and the 90+ bucket's own delta against its previous month-end value, and
SHALL link to the overdue payments filter.

#### Scenario: Mora card links out

- **WHEN** the user selects the mora panel action
- **THEN** they land on the payments list filtered to overdue

#### Scenario: Aging buckets render

- **WHEN** the API returns overdue aging data
- **THEN** the panel shows the three buckets with amount, installments and
  share, and their sum reconciles with the total overdue amount

#### Scenario: 90+ bucket delta

- **WHEN** the API returns `previous_amount` for the 90+ bucket
- **THEN** the footer states how much the +90-day overdue grew or fell
  relative to the previous month-end, and omits that clause when the field
  is absent
