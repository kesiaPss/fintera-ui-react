# Fix: lot area and unit pricing alignment

## Why

The admin lot forms have a units inconsistency. The backend stores lot
`length`/`width` in meters, but the form labels render the project's linear
unit (`linearUnitLabel(measurementUnit)`: "ft", "varas"), so an admin editing a
varas² project types meters into fields labeled "varas". The area is computed
correctly as `l × w` converted to the project unit, but the conversion factors
(`M2_TO_FT2_FACTOR`, `M2_TO_VARA2_FACTOR`, `AREA_CONVERSION_FROM_M2`) are
duplicated in both the create and edit pages.

With the backend change `fix-lot-area-unit-pricing` (FinteraAPI), `area`
becomes **unit-native**: `LotResponse.area`, `lot_area` in contracts, and the
public catalog area arrive already converted to the project's unit. The edit
form's automatic manual-area detection compares raw `length * width` (m²)
against `data.area`, so once the API returns unit-native areas every non-m² lot
would falsely activate "manual area" mode. `price_per_square_unit` is
interpreted per the project's unit (price = unit-native area × PPU), which the
frontend already does but must now rely on without re-converting `area`.

## What Changes

- Lot create/edit forms label length and width in **meters ("m")** always,
  regardless of the project's measurement unit: the values entered and stored
  are meters and are never converted.
- Extract the duplicated area conversion factors from the create and edit lot
  pages into `src/shared/utils/units.js` as `convertArea(value, from, to)` and
  `convertAreaFromM2(value, unit)`, and use them from both pages. The existing
  m² → project-unit conversion for `displayedArea` and `calculatedPrice` is
  kept as is.
- Lot edit form: the automatic manual-area detection compares against the
  unit-native area (l × w converted to the project's unit), or relies on
  `override_area` alone; raw m² vs `data.area` no longer falsely triggers the
  override.
- Display surfaces (`LotCard`, `LotDetailsModal`, lots list) render
  `lot.area`/`override_area` as-is with `areaUnitLabel` — the API now delivers
  unit-native areas, so no client-side multiplication is added.
- Project unit-change dialog copy updated: changing the unit now converts the
  price per unit and recalculates lot prices; lot measurements no longer
  change.
- Optional: the project form's price-per-unit field shows the selected unit
  ("Price per varas²") via updated `projects.pricePerUnit` locale strings.
- Review client-facing consumers (`reserve` flow, project cards) for stale m²
  assumptions and raw unit strings.
- **Dependency:** FinteraAPI `fix-lot-area-unit-pricing` must land first or
  simultaneously; this change consumes unit-native `area` values.

## Capabilities

### New Capabilities

- `lot-units-ui`: unit model for lot dimensions, areas, and pricing in the UI
  (meters for length/width, project unit for areas and PPU).

### Modified Capabilities

_None._

## Impact

- `src/features/projects/pages/lots/create/index.jsx`,
  `src/features/projects/pages/lots/edit/index.jsx` (labels, centralized
  conversions, override detection).
- `src/shared/utils/units.js` (+ `units.test.js`): new conversion helpers.
- `src/features/projects/components/lots/LotCard.jsx`,
  `LotDetailsModal.jsx`, `src/features/projects/pages/lots/index.jsx`
  (display-only verification, "m" labels).
- `src/features/projects/pages/edit/index.jsx` (unit-change dialog copy),
  `src/features/projects/components/ProjectForm.jsx` and
  `src/locales/{en,es}.json` (price-per-unit label, optional).
- `src/features/projects/pages/reserve/index.jsx` and
  `src/features/projects/components/index.jsx` (client-facing audit).
- Tests: `CreateLot.test.jsx`, `EditLot.test.jsx`, `units.test.js`,
  `LotCard.test.jsx`, `LotDetailsModal.test.jsx`.
- Requires the FinteraAPI contract from `fix-lot-area-unit-pricing`
  (unit-native `area`).
