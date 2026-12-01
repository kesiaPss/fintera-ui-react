# Tasks: add-app-name-in-terms-template

## 1. Dynamic terms copy

- [x] 1.1 Replace the bundled "Fintera" occurrences in the `termsAndConditions` blocks of `src/locales/es.json` and `src/locales/en.json` with `{appName}`.
- [x] 1.2 Add the brand-token helper `src/shared/utils/brandTokens.js` with plain-text and HTML-safe replacement.
- [x] 1.3 Update the legal editor hints to explain that `{appName}` is replaced with the configured application name.

## 2. Rendering

- [x] 2.1 `src/features/settings/pages/terms&condition/index.jsx` — read `branding.app_name`, pass `{ appName }` to localized terms, and resolve the marker in arrays and custom text/HTML.
- [x] 2.2 `src/shared/modals/LoginTermsModal.jsx` — apply the same resolution to the fallback sections, contact-free copy and custom content.
- [x] 2.3 `src/shared/editor/termsTemplate.js` — document that the generated HTML keeps the `{appName}` marker.

## 3. Tests

- [x] 3.1 Add `src/shared/utils/brandTokens.test.js` for plain-text replacement, empty names and HTML escaping.
- [x] 3.2 Update `src/shared/editor/termsTemplate.test.js` to assert the marker and the absence of a hardcoded brand name.
- [x] 3.3 Update `src/features/settings/pages/terms&condition/index.test.jsx` for the configured name in the fallback and in custom content.
- [x] 3.4 Update `src/shared/modals/LoginTermsModal.test.jsx` for the configured name in the fallback and in custom content.

## 4. Documentation

- [x] 4.1 Update `documentation/features/branding-settings.md`.
- [x] 4.2 Update `src/features/docs/content/en/administration/terms-and-conditions.md` and the Spanish counterpart.
- [x] 4.3 Update `src/features/docs/content/en/administration/settings-and-branding.md` and the Spanish counterpart.

## 5. Verification

- [x] 5.1 `npx openspec validate add-app-name-in-terms-template --type change --strict` passes.
- [x] 5.2 `npm run verify` passes.
