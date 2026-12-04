# Remove the income-proof setting

## Why

The backend drops the `require_income_proof` configuration entirely: the
reservation wizard no longer asks for a proof of income, and the API will stop
accepting or returning the field. Keeping the switch in Configuración >
Finanzas leaves admins with a control that has no effect, and the stale
`require_income_proof` default keeps the removed key alive in the settings
cache and in save payloads.

The same backend change adds the missing migration for
`require_identity_document` and `require_tax_document`, so identity and RTN
remain the only supported document requirements.

## What Changes

- Remove the "Exigir comprobante de ingresos" toggle from the Finanzas
  document section. The section shows only identity and RTN.
- Remove `require_income_proof` from the general-settings defaults, boolean
  normalization and finance save payload.
- Remove the `branding.finance.requireIncome` and
  `branding.finance.requireIncomeHint` strings from both locales.
- Remove the stale income entry from the reservation error mapping and the
  `reservations.sellerWizard.documentsRequired.income` copy, so an
  `IDENTITY_DOCUMENTS_REQUIRED` response maps only identity and RTN.
- Update the finance, general-settings and reservation tests to stop expecting
  the income field or switch.

## Capabilities

### Modified

- `settings`: the Finanzas document section configures only the identity and
  RTN requirements; the income-proof requirement no longer exists.

## Impact

- Affected specs: `settings`.
- Affected code:
  - `src/features/settings/components/FinanceSettingsForm.jsx`
  - `src/contexts/generalSettings.js`
  - `src/locales/en.json`, `src/locales/es.json`
  - `src/features/projects/pages/reserve/index.jsx`
- Tests: `FinanceSettingsForm.test.jsx`, `GeneralSettingsContext.test.jsx`,
  `src/features/projects/pages/reserve/index.test.jsx`.
- Documentation: the reservation implementation map no longer mentions a proof
  of income.
- Rollback: revert the source files. No API contract is added by this change;
  the frontend only stops sending and reading the removed field.
