# Admin settings and brand identity

The organization's application name and logos are managed from an admin-only
Settings area. Personal account settings remain separate.

## Routes

| Route | Purpose |
| --- | --- |
| `/settings` | Redirects to `/settings/general` |
| `/settings/general` | Application name, support contacts, legal details, locale and timezone |
| `/settings/finance` | Currency, prima/reserva percentages, payment-term range, hold hours and due windows |
| `/settings/notifications` | Customer email notifications and reminder settings |
| `/settings/branding` | Light/dark logos, guidance, and live previews |
| `/settings/user/:userId` | Personal account settings, unchanged |

The `/settings` route tree is wrapped in `AdminRoute`. Admins see a **Settings**
entry in both sidebar variants; sellers and regular users do not, and direct
navigation shows the forbidden page. The personal profile link is labeled
**Account settings** to avoid confusion with the admin area.

## General

`/settings/general` is presented as open sections separated by dividers, with no
nested cards:

- **Application name** — `src/features/branding/components/AppNameForm.jsx`
  updates `app_name` through `brandingApi.update()` and previews the browser
  tab. The preview shows the bundled favicon (`/pwa-64x64.png`): the browser
  icon is not derived from the 4:1 wordmark.
- **Support** — support WhatsApp/email.
- **Legal and contact** — legal name, tax ID, address, website, terms
  effective date, and the Spanish/English terms content.
- **Regional** — default locale and timezone.

`/settings/finance` (`src/features/branding/pages/finance.jsx`, rendered by
`FinanceSettingsForm`) owns the money rules: default currency, prima min/max
percent of the lot price, reservation minimum percent of the prima, payment-term
min/max, reservation hold hours, and the reservation/down-payment due windows.
The down-payment windows must be at least the reservation window.

`/settings/notifications` (`src/features/branding/pages/notifications.jsx`) owns
**Notifications** — email notifications, overdue reminders, and upcoming
reminder lead time.

The terms content uses a reusable Quill editor
(`src/shared/editor/RichTextEditor.jsx`) with bold, italic, underline, H2/H3,
bullet/numbered lists, links, and clear-format. Each locale has a **Use default
template** action that loads the current i18n sections as editable HTML, so they
can be adjusted without retyping the legal text. The default sections contain
the `{appName}` marker instead of a bundled brand name. The Terms page and the
login terms modal replace that marker with the application name configured in
**Identity** at render time, so renaming the application updates the template
without saving it again. Custom content may use the same marker; content without
it renders unchanged. The character counter counts visible text and enforces
20,000 characters, matching the API. Saved content is HTML; the API sanitizes it
with an allow-list before persisting, and the Terms page and login modal
sanitize again before rendering. Legacy plain-text values still render as
paragraphs, and the contact block is rendered by the page/modal shell so it is
never duplicated by the editor content.

Each section uses `SettingsSection` and its own save/discard bar. Saving a section
updates only that section's values. How the request is built depends on what the
API supports (see **Partial updates** below).

`GeneralSettingsProvider` loads `GET /api/v1/settings` on startup, caches the
result in `fintera_general_settings`, and exposes `useGeneralSettings()`.
Formatting defaults are applied through `src/shared/utils/formatSettings.js`, so
`formatCurrency`, `formatLargeNumber`, and `formatDate` use the configured
currency/locale/timezone while record-specific values still win.

The Terms page and login terms modal render support/legal contact details from
the same settings context.

### Settings contract

| Group | Fields |
| --- | --- |
| Support/legal | `support_whatsapp`, `support_email`, `legal_name`, `legal_tax_id`, `legal_address`, `website`, `terms_effective_date` |
| Finance | `default_currency`, `down_payment_min_percent`, `down_payment_max_percent`, `reservation_min_percent`, `payment_term_min`, `payment_term_max`, `reservation_hold_hours`, `reservation_due_days`, `down_payment_due_days`, `down_payment_due_days_with_reservation` |
| Notifications | `email_notifications_enabled`, `upcoming_reminder_days`, `overdue_reminders_enabled` |
| Regional | `default_locale`, `timezone` |

`reservation_min_amount` is deprecated: the reservation minimum is now
`reservation_min_percent` (default 50) of the prima. The canonical financing rule
is `saldo de prima = prima − reserva`, `monto financiado = precio − prima`,
`cuota = monto financiado / plazo` — the reservation is an advance applied to the
prima and is never subtracted again. The reservation wizard, the payment
schedule modal/summary and the contract detail all follow it (bank/cash keep
treating the prima as zero).

Defaults preserve the previous behavior: 48 hold hours, 50% minimum reserve of
the prima, 7/14/21 due days, prima 20–80% of the price, terms 3–24 months, one
upcoming reminder day, notifications enabled, HNL, `es`,
and `America/Tegucigalpa`. Empty contact/legal values fall back to the current
hardcoded details: `support@omegatech.dev`, `+50431848112`, “Omegatech S. de
R.L.” and `https://omegatech.dev/`.

### Partial updates

The General settings page sends only the fields of the section being saved:
`PUT /api/v1/settings` merges the provided fields into the singleton row, so a
save never rewrites the other sections. The API must really merge the provided
fields; a replace-style handler would erase every other section. Fintera is
not in production, so there is no fallback for APIs without merge support.

The API still publishes the `supports_partial_updates` capability flag, but
FinteraUI does not branch on it. The flag is stripped before normalization: it
is never part of the settings snapshot, never cached in
`fintera_general_settings`, and never sent back to the API.

### External dependency

The extended settings require an additive FinteraAPI migration that adds these
columns and makes `PUT /api/v1/settings` merge provided fields. FinteraUI falls
back to defaults if the API does not return the new fields. FinteraWeb is the
follow-up consumer for the reservation minimum, currency/locale formatting, and
dynamic hold copy.

## Brand identity

`src/features/branding/components/BrandIdentityForm.jsx` manages pending logo
files and removals. It reuses the existing API:

- `brandingApi.uploadLogo(file, "light" | "dark")`
- `brandingApi.deleteLogo("light" | "dark")`

The section includes:

- `LogoGuidance` — recommended 640 × 160 px (4:1), minimum 320 × 80 px, 2 MB
  limit, PNG/JPEG/WebP, transparent background, horizontal wordmark guidance.
- `LogoUploadCard` — drag-and-drop, click, keyboard upload, preview, file
  metadata, remove/undo, and inline validation.
- `BrandPreview` — one combined sign-in-style preview (logo + name) with a
  light/dark toggle.
- `BrandSaveBar` (`src/features/branding/components/BrandSaveBar.jsx`) —
  appears when there are unsaved changes and offers Discard.

`src/features/branding/logoRules.js` owns the validation rules. File type and
the 2 MB limit are hard errors. Images below the recommended size or far from a
horizontal aspect ratio (outside roughly 2:1–6:1) show a non-blocking warning so
admins can still save.

Logos that are not configured fall back to the bundled assets. A missing dark
logo falls back to the configured light logo, and the preview notes this.

### Theme palette

`src/features/branding/components/PaletteSection.jsx` manages the brand theme
that the FinteraWeb landing consumes. It is rendered inside the brand identity
form, so palette and logo changes share one save bar.

- **Detection** — `src/features/branding/themePalette.js` draws the configured
  or pending light logo onto a small canvas, quantizes its opaque pixels, and
  ranks colors by area and saturation. All detected colors (up to the detector
  limit) are shown; each swatch has a copy action that copies its hex value
  with a check confirmation and toast. "Re-analyze" re-runs the extraction.
  Detection is client-side only; no API endpoint is added.
- **Suggestion** — the dominant saturated color becomes the primary role, a
  darker color the secondary role, and a blue-ish detected color (or the
  bundled accent) the accent role. The suggestion column and the preview
  reflect the detected proposal live for both light and dark modes.
- **Manual override** — each role has a hex input for the active light/dark
  mode. Editing a value overrides the proposal (it does not change the saved
  palette until applied). Values are normalized to `#RRGGBB`; invalid input
  shows an inline error and is ignored. Overrides reset when the logo changes.
- **Preview** — a primary button, a secondary chip, and an accent link render
  with the current proposal (suggestion plus overrides). A low text-contrast
  warning is advisory only.
- **Persistence** — "Apply this palette" stages the proposal into the palette,
  which the shared save bar persists with `brandingApi.updateTheme(theme)`.
  The request sends the six flat fields (`theme_primary`, `theme_secondary`,
  `theme_accent` and their `_dark` variants); the response is reconciled like
  logo writes.

The six fields are part of the branding payload (`DEFAULT_BRANDING`, cached in
`fintera_branding`). A `null` value means "use the consumer's bundled default".
FinteraUI does not re-theme its own tokens; FinteraWeb applies the palette to
its landing tokens in a separate change.

Logos that are not configured fall back to the bundled assets. A missing dark
logo falls back to the configured light logo, and the preview notes this.

Admin writes (`update`, `uploadLogo`, `deleteLogo`) apply the `branding`
payload returned by the API immediately through `applyBranding` in
`BrandingContext`, and `GET /api/v1/branding` is fetched with
`cache: "no-cache"`. This prevents the 60 s public cache from restoring the
previous logo in the sidebar, the live preview, or the save bar after an
upload, and it keeps the save bar honest after a rename.

The browser favicon stays on the bundled `/favicon.ico` and `/pwa-64x64.png`
(`index.html`) while branding is default. When custom branding is active
(custom `app_name` or logo), `BrandingProvider` swaps it for a canvas-drawn
monogram of the application name on the brand green (`#16A34A`) served as a
data URL — the 4:1 wordmark is never used as a favicon, and a real brand icon
would need a separate square upload.

## Motion and accessibility

Section changes use Framer Motion with `useReducedMotion` support. Upload cards
animate drag-over and preview changes, and the save bar slides in. Inputs have
labels and `aria-describedby`, validation uses `role="alert"`, the save status
uses `aria-live`, and the upload zone is keyboard operable.

## Internationalization

New strings use `settings.admin.*`, `branding.general.*`,
`branding.brandIdentity.*`, `branding.supportReservations.*`,
`branding.finance.*`, `branding.legal.*`, `branding.notifications.*`,
`branding.regional.*`, `branding.guidance.*`, `branding.preview.*`, and
`branding.upload.*` keys in `src/locales/en.json` and `src/locales/es.json`.

## Tests

- `src/features/branding/logoRules.test.js`
- `src/features/branding/themePalette.test.js`
- `src/features/branding/components/PaletteSection.test.jsx`
- `src/features/branding/api.test.js`
- `src/features/branding/components/AppNameForm.test.jsx`
- `src/features/branding/components/BrandIdentityForm.test.jsx`
- `src/features/branding/components/BrandIdentityForm.integration.test.jsx`
- `src/contexts/BrandingContext.test.jsx`
- `src/features/settings/components/GeneralSettingsForm.test.jsx`
- `src/features/settings/components/FinanceSettingsForm.test.jsx`
- `src/shared/editor/RichTextEditor.test.jsx`
- `src/shared/editor/termsTemplate.test.js`
- `src/shared/utils/brandTokens.test.js`
- `src/shared/utils/sanitizeHtml.test.js`
- `src/features/settings/pages/terms&condition/index.test.jsx`
- `src/contexts/GeneralSettingsContext.test.jsx`
- `src/shared/utils/formatters.test.js`
- `src/features/projects/pages/reserve/reserveRules.test.js`
- `src/features/projects/pages/reserve/ReserveWizard.test.jsx`
- `src/features/projects/pages/paymentInstructions/PaymentInstructionsPage.test.jsx`
- `src/shared/modals/LoginTermsModal.test.jsx`
- `src/contexts/__tests__/LocaleContext.test.jsx`
- `src/shared/sidebar/Sidebar.test.jsx`
- `src/Router.test.jsx`
- `src/contexts/BrandingContext.test.jsx`
- `src/shared/branding/BrandingLogo.test.jsx`

Run `npm run verify` after changes.
