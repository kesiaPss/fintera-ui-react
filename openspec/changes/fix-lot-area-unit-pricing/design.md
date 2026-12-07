# Design: fix-lot-area-unit-pricing

## Context

FinteraAPI stores lot `length`/`width` in meters and an area unit per project
(`m2`, `ft2`, `vara2`). The UI today:

- Labels length/width inputs with the project's **linear** unit
  (`linearUnitLabel`: "m", "ft", "varas") in both lot forms and display
  components, but the stored values are meters — a varas² project shows
  "varas" inputs that actually hold meters.
- Computes area as `l × w` (m²) converted to the project unit via
  `AREA_CONVERSION_FROM_M2`, with the factors (`M2_TO_FT2_FACTOR = 10.7639`,
  `M2_TO_VARA2_FACTOR = 1.431`) duplicated in
  `lots/create/index.jsx` and `lots/edit/index.jsx`.
- The edit form auto-detects a manual area override by comparing raw
  `data.length * data.width` (m²) against `data.area`
  (`Math.abs(calcArea - data.area) > 0.1`).
- A backend change (`fix-lot-area-unit-pricing`, FinteraAPI) makes `area`
  **unit-native** in `LotResponse`, contract `lot_area`, and the public
  catalog: the value arrives already converted to the project's unit.
  `price_per_square_unit` (PPU) is per the project's unit, so
  `price = unit-native area × PPU` (e.g. varas² project, PPU 100, lot
  20×10 m → 286.2 varas² → 28,620).

## Goals / Non-Goals

**Goals**

- State the unit model explicitly and consistently across the UI: meters for
  length/width everywhere; project unit for areas and PPU.
- Keep the m² → project-unit conversion for form-computed areas, but
  centralize the factors in one shared module.
- Fix the edit form's false "manual area" detection once areas are
  unit-native.
- Keep display surfaces reading `lot.area`/`override_area` verbatim with
  `areaUnitLabel` (no double conversion).
- Update the copy that promises measurements get converted when the project
  unit changes (they no longer do).

**Non-Goals**

- No backend work; the FinteraAPI change is separate
  (`fix-lot-area-unit-pricing`).
- No redesign of the lot forms or the reserve wizard.
- No historical data migration in the UI; existing lots are read through the
  same unit-native contract.
- No change to `override_price` detection (`effective_price ≠ price`
  fallback), which stays as is.

## Decisions

### Unit model

- **Length/width are always meters.** What the admin types in the lot forms is
  meters, and it is saved as meters — never converted, not even when the
  project's measurement unit changes. Labels therefore always say "m"
  (`linearUnitLabel` is dropped from these labels in favor of a constant "m").
- **Areas are in the project's unit.** A form-computed area is
  `convertAreaFromM2(l × w, unit)`; `override_area`, when present, is also in
  the project's unit. Lot price is `unit-native area × PPU`.
- Display surfaces (`LotCard`, `LotDetailsModal`, lots list, reserve header)
  render the API's `area`/`override_area` verbatim, labeled with
  `areaUnitLabel`, because the API now returns unit-native values.

### Centralized conversion helpers

- Move the factors into `src/shared/utils/units.js` next to the existing label
  helpers, exposing `convertArea(value, from, to)` and
  `convertAreaFromM2(value, unit)` (thin wrappers over
  `M2_TO_FT2_FACTOR` / `M2_TO_VARA2_FACTOR`). The duplicated constants and the
  local `AREA_CONVERSION_FROM_M2` map are removed from both lot pages, which
  import the helpers instead. `src/shared/utils/areaUtils.js` keeps
  `calculateLotAreas`/`formatArea` (used by `LotDetailsModal` for
  alternate-unit details) but can delegate to the shared factors to avoid a
  third copy.

### Manual-area detection on edit

- With unit-native `data.area`, the m² comparison
  `length * width` vs `data.area` misfires for every non-m² lot. The
  detection compares `data.area` against the converted computed area
  (`convertAreaFromM2(length * width, measurement_unit)`), or — simpler and
  less fragile — trusts `data.override_area` alone: if
  `override_area > 0`, the form opens in manual mode with that value;
  otherwise it opens in computed mode. The final choice is made during
  implementation; the spec requires only that a unit-native non-override lot
  does not open in manual mode.
- The price-override fallback (`effective_price ≠ price` within 0.1) is
  unchanged.

### Unit-change dialog copy

- Changing the project's measurement unit now converts the price per unit and
  recalculates lot prices; measurements are untouched. The confirm dialog copy
  in `src/locales/{en,es}.json`
  (`projects.measurementUnitChangeWarning`) is updated accordingly; the
  confirmation flow itself stays.

### Price-per-unit label (optional)

- `ProjectForm` may render the selected unit next to the PPU field
  ("Precio por varas²") using `areaUnitLabel(values.measurement_unit)`; the
  `projects.pricePerUnit` strings gain a `{unit}` placeholder. Purely
  presentational, guarded to degrade to the current text when no unit is set.

### Client-facing audit

- `src/features/projects/pages/reserve/index.jsx` builds the reservation
  header itself: `lotDimensions` appends the raw unit string (`"m2"`) to a
  meter dimension and `headerArea` falls back to raw m² `l × w`. These labels
  move to the shared helpers ("m" for dimensions; the m² fallback converts to
  the project unit) so the client wizard agrees with the unit-native API
  values.
- `src/features/projects/components/index.jsx` keeps a private
  `unitLabel` (with "v²" for varas²) that diverges from `areaUnitLabel`; it
  consolidates on the shared helper.

## Risks and tradeoffs

- **Ordering with the backend:** if the UI ships first, unit-native displays
  would show m² values with a converted label for non-m² projects. The
  backend change must land first or simultaneously; until then this is a
  no-op risk if merged late.
- **Override semantics:** trusting `override_area` alone assumes the backend
  persists and returns it reliably for historically manual lots; the
  comparison-based fallback is kept as a safety net only if it compares
  unit-native values.
- **Copy-only scope for the unit-change dialog:** existing lots created
  before the meters model may hold values already entered under the wrong
  label; no data migration is attempted — corrections are manual per lot, as
  decided with the product owner.

## Migration

None. The UI reads the same fields under the new unit-native contract; the
shared helpers are additive and the duplicated constants are deleted in the
same change.

## Rollback

Revert the source files: labels, helpers, and override detection return to
their previous behavior. No persisted state, no API contract change from the
UI side.
