# Design — Seller reservation identity, RTN documents, and shareable payment accounts

## Shared identity helpers

`formatCedula`/`formatRTN` were duplicated in `UserForm.jsx` and
`PersonalInfoForm.jsx` and missing from the reserve wizard. New
`src/shared/utils/identity.js` owns the single implementation:

- `onlyDigits`, `formatIdentity` (4-4-5), `formatRTN` (4-4-5-1),
  `isValidIdentity` (13), `isValidRTN` (14).
- `UserForm` re-exports `formatIdentity as formatCedula` and `formatRTN` so the
  edit page keeps importing them from its previous location.
- The historical-client form formats the identity for display and typing, but
  does not enforce the length: migrated records carry legacy values.

## Reserve wizard

### Client step (`ReserveStepClient.jsx` / `ReserveWizard.jsx`)

- Formatting happens in `handleFieldChange` (typing), `restoreDraft` and
  `handleUserSelect`, so saved drafts and searched clients render formatted.
- `validateClientFields` (create mode, no selected client) errors per field:
  identity `reservations.clientRequired` / `users.invalidIdentity`, RTN
  `reservations.clientRequired` / `users.invalidRTN`. The RTN is required for
  new clients to match `UserForm`.
- `ReserveStepClient` renders `users.identityPlaceholder` /
  `users.rtnPlaceholder`, `inputMode="numeric"`, and the RTN field error.
- `Reserve` (`index.jsx`) appends `user[identity]`/`user[rtn]` with
  `replace(/\D/g, "")` so the API keeps receiving digits only.

### Documents step (`ReserveStepDocuments.jsx`)

- The income row, `documents` state, `handleFileChange`, `removeDocument` and
  the `requireIncomeProof` prop are removed. The RTN becomes its own row with
  `rtnDocTitle`/`rtnDocDescription`, `requirements.tax` badge, upload/remove
  and inline `errors.rtnDocument`.
- `validateRequiredDocuments` loses the income branch; the progress counter
  counts identity + RTN only.
- A backend `IDENTITY_DOCUMENTS_REQUIRED` rejection with `missing: ["income"]`
  shows the income message as a banner (the setting is kept for API
  compatibility but the wizard no longer satisfies it).

## Payment accounts sharing

- `Reserve` fetches `projectsApi.listPaymentInstructionsCached(id)` inside the
  header load with `.catch(() => ({ payment_instructions: [] }))`, so a failure
  never blocks the reservation. Accounts are sorted default-first and passed to
  the wizard as `paymentAccounts`.
- The documents step renders a "Transfer details" section under the receipt
  row: bank, default chip, type · full account number · currency, holder, and a
  "Copy details" button per account.
- The copied text is built from `paymentInstructions.*` labels plus the
  reservation amount and the account's instructions note; success shows
  `common.copiedToClipboard`, failure `copyAccountError`.
- This context intentionally shows the full number (the seller must verify and
  share it); the masking rule from the `bank-accounts` spec keeps applying to
  admin lists and previews.

## i18n

New keys under `reservations.sellerWizard` (en/es): `rtnDocTitle`,
`rtnDocDescription`, `paymentAccountsTitle`, `paymentAccountsSubtitle`,
`copyAccount`, `copyAccountError`, `noPaymentAccounts`. Removed the now-unused
`incomeDocTitle`, `incomeDocDescription` and `rtnFile`. Reused
`users.invalidIdentity`, `users.invalidRTN`, `users.identityPlaceholder`,
`users.rtnPlaceholder`, `paymentInstructions.*` labels and
`common.copiedToClipboard`.

## Testing

- `src/shared/utils/identity.test.js`: grouping, overlong input, validators.
- Wizard tests: DNI/RTN formatting while typing, per-field blocking errors,
  RTN-row documents step, payload without `documents`.
- Reserve page tests: digits-only identity/RTN in the contract body, accounts
  section listing default first and copying the full number.
