## Why

The redesigned seller reservation wizard (PR #154) still computed its payment
plan locally, duplicating the schedule rules the API owns, and the documents a
reservation needs were decided by the interface rather than by the deployment:
the wizard treated every upload as optional while the customer portal hardcoded
identity and RTN as required. The reservation receipt could only be attached
after the contract existed, even though the create response already returns the
reservation payment.

## What Changes

- The step-2 payment plan is rendered from `GET /api/v1/public/financing/preview`
  (debounced, cancellable, stale-guarded) and falls back to the local computation
  while the request is pending or unavailable. Pricing codes returned by the
  preview surface through the same field errors the local validation uses.
- Document requirements come from the settings (`require_identity_document`,
  `require_tax_document`, `require_income_proof`): rows show Required/Optional,
  the progress counter only counts required documents, and "Crear reserva" is
  blocked while a required document is missing. The API's
  `422 IDENTITY_DOCUMENTS_REQUIRED` response maps its `missing` kinds onto the
  corresponding rows.
- The reservation receipt becomes uploadable in the wizard: after the contract is
  created, the file is attached to the reservation payment returned by the create
  response. A failed upload warns without losing the reservation.
- The Finanzas settings page gains the three document toggles.

## Impact

- `src/features/projects/api.js`, `src/features/projects/pages/reserve/*`
  (`useFinancingPreview.js`, `reserveMath.js`, `reserveRules.js`,
  `ReserveStepFinancing.jsx`, `ReserveStepDocuments.jsx`, `ReserveWizard.jsx`,
  `index.jsx`), `src/features/settings/components/FinanceSettingsForm.jsx`,
  `src/contexts/generalSettings.js`, `src/lib/apiClient.js` (rejections now carry
  the parsed `body`), locales and tests.
- Depends on the API PR that ships the preview endpoint and the document
  requirement settings; until it is deployed, the wizard keeps its local plan and
  the toggles fall back to the reference defaults.
