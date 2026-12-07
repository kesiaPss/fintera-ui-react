# Tasks: fix-lot-area-unit-pricing

## 1. Shared unit helpers

- [x] 1.1 `src/shared/utils/units.js` — add `convertArea(value, from, to)` and `convertAreaFromM2(value, unit)` with the `m2`/`ft2`/`vara2` factors (`10.7639`, `1.431`); keep them the single source of truth.
- [x] 1.2 `src/shared/utils/units.test.js` — cover `convertArea`/`convertAreaFromM2` for m², ft² and varas², including 200 m² → 2152.78 ft² / 286.2 varas² and unknown-unit fallback to m².
- [x] 1.3 Optionally re-export the factors from `src/shared/utils/areaUtils.js` through the shared ones so `calculateLotAreas` has no private copies.

## 2. Lot create and edit forms

- [x] 2.1 `src/features/projects/pages/lots/create/index.jsx` — label length/width in meters ("m") instead of `linearUnitLabel(measurementUnit)`; remove the local `M2_TO_FT2_FACTOR`/`M2_TO_VARA2_FACTOR`/`AREA_CONVERSION_FROM_M2` constants and use `convertAreaFromM2` for `displayedArea`; keep `calculatedPrice = displayedArea × price_per_square_unit` unchanged.
- [x] 2.2 `src/features/projects/pages/lots/edit/index.jsx` — same label and helper changes as create.
- [x] 2.3 `src/features/projects/pages/lots/edit/index.jsx` — fix the automatic manual-area detection so a unit-native non-override `data.area` does not activate the override: compare against the converted computed area or rely on `override_area` only.
- [x] 2.4 Keep the price-override fallback (`effective_price` vs `price`) and the submit payloads (`length`, `width`, `area`, `override_*`) behavior-compatible; verify against the API contract.

## 3. Area display consumers

- [x] 3.1 `src/features/projects/components/lots/LotCard.jsx` — render `override_area ?? area` verbatim with `areaUnitLabel` (no re-conversion) and label dimensions with meters ("m").
- [x] 3.2 `src/features/projects/components/lots/LotDetailsModal.jsx` — same: unit-native `displayArea` with `areaUnitLabel`, meters for dimension/facts labels; verify the `calculateLotAreas` alternate-unit details still read correctly with a unit-native input.
- [x] 3.3 `src/features/projects/pages/lots/index.jsx` — verify the list summary prices (`effective_price`/`price`) and card rendering need no area conversion; adjust only if a stale m² assumption is found.

## 4. Project form and copy

- [x] 4.1 `src/locales/en.json` and `src/locales/es.json` — update `projects.measurementUnitChangeWarning`: changing the unit converts the price per unit and recalculates lot prices; measurements do not change.
- [x] 4.2 `src/features/projects/pages/edit/index.jsx` — verify the confirmation dialog flow is unchanged; no behavior change beyond copy.
- [x] 4.3 (Optional) `src/features/projects/components/ProjectForm.jsx` — show the selected unit in the PPU label via `areaUnitLabel(values.measurement_unit)`; add a `{unit}` placeholder to `projects.pricePerUnit` in both locales, degrading to the current text when no unit is set.

## 5. Client-facing audit

- [x] 5.1 `src/features/projects/pages/reserve/index.jsx` — dimension label uses meters ("m") instead of the raw unit string; the m² `headerArea` fallback converts to the project unit before display; `lotArea` from the API is shown verbatim with `areaUnitLabel`.
- [x] 5.2 `src/features/projects/components/index.jsx` — replace the private `unitLabel` ("v²") with the shared `areaUnitLabel` so project cards match the rest of the UI.
- [x] 5.3 Confirm no other consumer assumes `lot.area` is m² (grep for `\.area` across `src/features`); document findings in the change PR description.

## 6. Tests and verification

- [x] 6.1 `src/features/projects/pages/__tests__/CreateLot.test.jsx` — length/width labels say meters regardless of project unit; area preview converts to the project unit.
- [x] 6.2 `src/features/projects/pages/__tests__/EditLot.test.jsx` — a varas² lot with unit-native `area` and no `override_area` opens in computed (not manual) mode; an `override_area` lot opens in manual mode with the stored value.
- [x] 6.3 `src/features/projects/components/lots/LotCard.test.jsx` and `LotDetailsModal.test.jsx` — areas render verbatim with the project-unit label.
- [x] 6.4 Run `npx openspec validate --changes` and `npm run verify` (lint + test:run + build).
