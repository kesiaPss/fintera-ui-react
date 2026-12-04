# Tasks: remove-income-proof-setting

## 1. Finance settings form

- [x] 1.1 `src/features/settings/components/FinanceSettingsForm.jsx` — remove
  `require_income_proof` from `DOCUMENT_FIELDS` and delete the third document
  toggle, leaving identity and RTN only.

## 2. Settings state

- [x] 2.1 `src/contexts/generalSettings.js` — remove `require_income_proof` from
  `DEFAULT_GENERAL_SETTINGS` and `BOOLEAN_FIELDS`.

## 3. Copy and reservation mapping

- [x] 3.1 `src/locales/es.json`, `src/locales/en.json` — delete
  `branding.finance.requireIncome` and `branding.finance.requireIncomeHint`.
- [x] 3.2 `src/locales/es.json`, `src/locales/en.json` — delete
  `reservations.sellerWizard.documentsRequired.income`.
- [x] 3.3 `src/features/projects/pages/reserve/index.jsx` — remove the `income`
  entry and its special handling from the `IDENTITY_DOCUMENTS_REQUIRED` error
  mapping.

## 4. Tests

- [x] 4.1 `src/features/settings/components/FinanceSettingsForm.test.jsx` — drop
  the income fixture, assert only two document switches, and exercise the
  changed-field payload with the identity toggle.
- [x] 4.2 `src/contexts/GeneralSettingsContext.test.jsx` — remove the income
  default and normalization assertions.
- [x] 4.3 `src/features/projects/pages/reserve/index.test.jsx` — drop the income
  fixture and assert identity/RTN inline errors instead.

## 5. Documentation and verification

- [x] 5.1 `documentation/design/implementation-map.md` — remove the proof of
  income from the reservation wizard description.
- [x] 5.2 `grep -rn "require_income_proof\|requireIncome\|documentsRequired.income" src`
  returns no references.
- [x] 5.3 `npm run test:run` passes.
- [x] 5.4 `npm run lint` passes.
- [x] 5.5 `npm run build` passes.
