# Proposal — Seller reservation identity, RTN documents, and shareable payment accounts

## Why

Three inconsistencies in the seller reservation wizard
(`/projects/:id/lots/:lot_id/contracts/create`):

1. When the seller creates a new client, the identity and RTN fields are free
   text: no dashes, no digit-count validation, and the values are sent to the
   API exactly as typed. Every other client-creation surface
   (`Usuarios → Crear/Editar`, profile editing) formats the DNI as
   `0999-1999-00999` (13 digits) and the RTN as `0999-1999-00999-0`
   (14 digits) and validates the lengths.
2. The documents step mixes the "Proof of income" upload with the RTN upload in
   one row. The income proof is irrelevant for a reservation: that slot must be
   exclusively the client RTN, as its own row.
3. The reservation receipt is optional, but the seller has no way to see the
   project's payment accounts while reserving, so they cannot copy and share
   the transfer details with the client from that screen.

## What Changes

- The wizard formats the identity and RTN with dashes while typing, restores
  drafts and selected clients formatted, validates 13/14 digits, and makes the
  RTN required for new clients — matching `UserForm`.
- The submit body sends identity and RTN as digits only.
- The documents step drops the proof-of-income row, upload and validation; the
  RTN becomes a dedicated row (title, description, Required/Optional badge,
  upload/remove, inline error). The progress counter counts identity + RTN only.
  The `require_income_proof` setting and its admin toggle remain, but the
  wizard no longer reads it; a backend `income` rejection surfaces as a banner.
- The reserve page loads the project's payment instructions (best effort) and
  the documents step lists them below the receipt with the number shown in
  full and a "Copy details" button per account, so the seller can share the
  transfer details with the client.

## Capabilities

### Modified Capabilities

- `contracts`: reservation clients are validated with Honduran identity/RTN
  formats; the documents step requests identity and RTN only, and shows the
  project's payment accounts for sharing.

### Modified Capabilities (new deltas)

- `bank-accounts`: the reservation wizard's share context shows the full
  account number (the masking rule keeps applying to admin lists/previews).

## Impact

- `src/shared/utils/identity.js` (new) and its tests
- `src/features/users/components/UserForm.jsx`,
  `src/shared/forms/PersonalInfoForm.jsx`,
  `src/features/seller/pages/clients/historical/index.jsx`
- `src/features/projects/pages/reserve/` (`ReserveStepClient.jsx`,
  `ReserveStepDocuments.jsx`, `ReserveWizard.jsx`, `reserveRules.js`,
  `index.jsx`) and their tests
- `src/locales/en.json`, `src/locales/es.json`
- `documentation/` reservation guide (es/en)
- Supersedes the income-proof requirement inside the still-open change
  `add-reserve-wizard-preview-and-documents`; that change's delta must be
  reconciled when archived.
