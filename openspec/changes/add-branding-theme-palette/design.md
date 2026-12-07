## Context

`09b - Configuración marca` (pen.dev frame `oPD9o`) extends brand identity with a palette section. FinteraWeb already consumes the public branding payload (`app_name`, `logo_url`, `logo_dark_url`) and caches it in localStorage, so the palette can travel through the same contract. FinteraUI remains the admin surface and does not apply the palette to its own tokens.

## Decisions

### Palette source and suggestion

- Detection runs client-side on the logo already selected or configured, using a canvas bitmap and color quantization. No API endpoint is added for detection; the browser has the file and the bundled logo is same-origin.
- The suggestion maps the dominant saturated color to **primary**, a darker shade to **secondary**, and a contrast-safe link color to **accent**. The bundled landing defaults (`#22C55E`, `#16A34A`, `#2563EB` and their dark counterparts) are used when detection or mapping is inconclusive.
- "Matches the logo" compares the suggestion with the detected dominant color within a small distance; it is informational, never blocking.

### Light and dark values

- The API stores six values: three light and three dark. The UI edits one trio at a time behind the existing light/dark preview switch. Defaults for dark are the bundled landing dark values.

### State and persistence

- `PaletteSection` owns pending palette state and reports `hasChanges` to `BrandIdentityForm`, which already owns the save bar. Palette changes and logo changes are submitted together by the existing form submit.
- `brandingApi.updateTheme(theme)` sends the six fields under the `branding` envelope. The response is reconciled exactly like logo writes: `refresh()` first, then `applyBranding(response)` so a stale GET cannot resurrect old values.
- `DEFAULT_BRANDING` gains the six keys (null means "use bundled defaults") and `applyBranding` already merges known keys, so caching and partial writes need no new mechanism.

### Validation and accessibility

- Hex inputs are normalized (trim, leading `#`, case-insensitive) and validated against `^#?[0-9a-fA-F]{6}$`. Invalid values are inline errors and do not count as changes.
- Swatches and preview blocks carry accessible labels; the palette section follows the existing section heading and spacing patterns.

## Risks and tradeoffs

- **Contrast:** a manually chosen primary can fail WCAG against the text drawn on it. The preview uses the same foreground rule as the design (dark ink on light greens, white on dark values) and shows the contrast ratio at a warning level; saving is allowed because the palette targets the public landing, where the consumer applies its own foreground logic.
- **Detection quality:** quantization can pick anti-aliased or background colors. Detection ranks by area and saturation, ignores near-white/near-black unless nothing else is found, and always offers the bundled defaults plus manual override.
- **Stale cache:** admins always revalidate branding (`cache: "no-cache"`); the new fields ride along. FinteraWeb's cache policy is handled in its own change.

## Migration

No data migration in FinteraUI. Old cached branding snapshots lack the new keys; `readCachedBranding` merges over `DEFAULT_BRANDING`, so absent keys become `null` (bundled defaults). The API dependency is additive and nullable.

## Rollback

Removing the palette section leaves the six stored fields unused; FinteraWeb falls back to bundled tokens because missing values are treated as defaults. No destructive migration is required.
