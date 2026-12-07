## Why

The brand identity page manages only the application name and logos. The redesigned `09b - Configuración marca` adds a theme palette: colors detected from the logo, role suggestions (primary/secondary/accent), manual overrides, and explicit light/dark values. Organizations need the FinteraWeb landing to match their brand; today its colors are compile-time constants, so every palette change requires a redeploy.

## What Changes

- New **Palette** section on `/settings/branding`: detect colors from the uploaded or pending logo, suggest primary/secondary/accent roles, allow manual hex overrides for light and dark, preview a button/chip/link, and stage changes in the existing save bar.
- Extend the branding payload with six optional theme colors: `theme_primary`, `theme_secondary`, `theme_accent`, `theme_primary_dark`, `theme_secondary_dark`, `theme_accent_dark`.
- Persist the palette through the existing branding write endpoint and cache it with the rest of the branding snapshot.
- Keep FinteraUI's own design tokens unchanged: the palette is a FinteraWeb concern; this app only administers and previews it.
- **Dependency:** FinteraAPI must accept and return the new fields (additive, backward compatible).
- **Out of scope:** FinteraWeb token consumption, which ships as a separate change in the FinteraWeb repository.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `branding`: adds palette detection, role suggestion, manual light/dark override, validation, persistence, and fallback behavior for the theme palette.

## Impact

- `src/features/branding/` (new palette UI and color utilities, API wrapper, tests).
- `src/contexts/branding.js` and `BrandingContext` (defaults and merge keys for the six theme fields).
- `src/locales/en.json` and `src/locales/es.json` (new strings).
- `documentation/features/branding-settings.md`.
- FinteraAPI branding contract (additive) and the FinteraWeb consumer (follow-up change).
