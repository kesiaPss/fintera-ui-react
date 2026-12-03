## 1. Financing plan preview

- [x] 1.1 Add `projectsApi.financingPreviewAPI.preview(params, {signal})` calling
  the public endpoint through `apiClient`.
- [x] 1.2 Add `useFinancingPreview` with a 350 ms debounce, `AbortController` on
  cleanup and a monotonic request-id stale guard; only known pricing codes
  surface as an error, transport failures stay silent.
- [x] 1.3 Map the preview into the existing plan shape (`buildPreviewPlan`) and
  render it in `ReserveStepFinancing`, keeping `buildPaymentPlan` as the fallback
  and the "dates are estimates" wording.
- [x] 1.4 Map pricing codes to the existing field errors
  (`pricingErrorToFieldError`), preferring the server's limit details, and block
  advancing the step on them.
- [x] 1.5 Tests: hook (params, signal, debounce, disabled, stale response,
  abort-on-unmount), mapping, and wizard rendering for success, failure and
  rejected plans.

## 2. Document requirements

- [x] 2.1 Declare `require_identity_document`, `require_tax_document` and
  `require_income_proof` in `generalSettings.js` defaults and boolean
  normalization; pass them from `reserve/index.jsx` into the wizard.
- [x] 2.2 Render Required/Optional chips per document row and count only required
  documents in the progress indicator.
- [x] 2.3 Block "Crear reserva" while a required document is missing
  (`validateRequiredDocuments`) and map a `422 IDENTITY_DOCUMENTS_REQUIRED`
  response onto the named rows as inline errors.
- [x] 2.4 Add the three switches to `FinanceSettingsForm` with helpers that state
  the consequence, saving only the fields that changed.
- [x] 2.5 Tests: normalization, chips, required-only counter, blocked submit,
  server `missing` mapping, and the settings save payload.

## 3. Reservation receipt upload

- [x] 3.1 Make the receipt row uploadable (PDF/JPG/PNG, 10 MB checked inline) and
  include the file in the submit payload.
- [x] 3.2 After `createContract`, upload it with `paymentsApi.uploadReceipt` using
  the reservation payment id from the response; warn but keep the reservation on
  upload failure; skip silently when the response carries no payment.
- [x] 3.3 Tests for all three outcomes.

## 4. Supporting changes

- [x] 4.1 `apiClient` rejections now carry the parsed `body`, so detail fields
  (`min_amount`, `missing`, …) reach callers.
- [x] 4.2 Remove the duplicated `branding.finance` block that `es.json` carried
  since the settings split (the second, effective one is kept).
- [x] 4.3 Add every new string to `src/locales/en.json` and `es.json` and verify
  key parity.

## 5. Verification

- [x] 5.1 `npm run verify` (lint, tests, build).
- [ ] 5.2 Against the deployed API PR: change a document requirement in Finanzas
  and confirm the wizard reflects it without a redeploy, then create a
  reservation with the receipt attached and confirm the upload lands on the
  reservation payment.
