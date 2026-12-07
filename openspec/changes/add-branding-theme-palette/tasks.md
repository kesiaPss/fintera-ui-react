## 1. Contract and state

- [x] 1.1 Add `theme_primary`, `theme_secondary`, `theme_accent`, `theme_primary_dark`, `theme_secondary_dark`, `theme_accent_dark` to `DEFAULT_BRANDING` in `src/contexts/branding.js` (defaults `null`).
- [x] 1.2 Add `brandingApi.updateTheme(theme)` in `src/features/branding/api.js` sending the six fields under the `branding` envelope.
- [x] 1.3 Confirm `applyBranding` and `readCachedBranding` carry the new keys without changes; adjust only if the key-count contract breaks.

## 2. Color utilities

- [x] 2.1 Add `src/features/branding/themePalette.js` with hex parsing/normalization/validation, color naming, logo color extraction (canvas quantization) and role suggestion for light and dark.
- [x] 2.2 Add `src/features/branding/themePalette.test.js` covering validation, extraction from a small bitmap, role suggestion, and default fallbacks.

## 3. Palette UI

- [x] 3.1 Add `src/features/branding/components/PaletteSection.jsx`: detected swatches, re-analyze, suggestion rows with match badge, apply-suggestion action, per-role hex inputs, light/dark switch, and button/chip/link preview.
- [x] 3.2 Render `PaletteSection` inside `BrandIdentityForm` before `BrandPreview` and merge its pending state into the existing submit and save bar.
- [x] 3.3 Add `src/features/branding/components/PaletteSection.test.jsx` for detection, manual override validation, staged save, and defaults.
- [x] 3.4 Add i18n keys under `branding.palette.*` in `src/locales/en.json` and `src/locales/es.json`.
- [x] 3.5 Show every detected color (up to the detector limit) and add a copy-to-clipboard action with check/toast feedback.
- [x] 3.6 Make the suggestion column and preview reflect detected colors dynamically, with manual overrides applied on top.

## 4. Documentation and verification

- [x] 4.1 Update `documentation/features/branding-settings.md` with the palette section, contract fields, and FinteraWeb consumption note.
- [x] 4.2 Run `npm run lint`, `npm run test:run`, and `npm run build` (or `npm run verify`).
