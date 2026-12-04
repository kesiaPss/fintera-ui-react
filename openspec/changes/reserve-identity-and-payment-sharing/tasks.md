# Tasks — Seller reservation identity, RTN documents, and shareable payment accounts

## 1. Shared identity helpers

- [x] 1.1 Create `src/shared/utils/identity.js` with `onlyDigits`,
  `formatIdentity` (4-4-5), `formatRTN` (4-4-5-1), `isValidIdentity` and
  `isValidRTN`.
- [x] 1.2 Add `src/shared/utils/identity.test.js` covering grouping while
  typing, preformatted and overlong input, and both validators.
- [x] 1.3 Reuse the helpers in `UserForm.jsx` (keeping the `formatCedula`
  re-export for the edit page) and `PersonalInfoForm.jsx`.
- [x] 1.4 Format the identity while typing in the seller historical-client form
  without enforcing the legacy length.

## 2. Reserve wizard client step

- [x] 2.1 Format the identity and RTN in `ReserveWizard.handleFieldChange`,
  `restoreDraft` and `handleUserSelect`.
- [x] 2.2 Validate the new client in `validateClientFields`: identity required
  with 13 digits, RTN required with 14 digits, per-field inline errors.
- [x] 2.3 Add placeholders, `inputMode` and the RTN error to
  `ReserveStepClient.jsx`.
- [x] 2.4 Send `user[identity]` and `user[rtn]` as digits only from
  `reserve/index.jsx`.

## 3. Reserve documents step

- [x] 3.1 Remove the proof-of-income row, `documents` state/handlers and the
  `requireIncomeProof` prop from the wizard; drop `documents` from the payload.
- [x] 3.2 Give RTN its own row in `ReserveStepDocuments.jsx` (title,
  description, Required/Optional badge, upload/remove, inline error) and count
  identity + RTN in the progress.
- [x] 3.3 Update `validateRequiredDocuments` to identity + RTN only and map a
  backend `income` rejection to a banner in `reserve/index.jsx`.
- [x] 3.4 Remove the unused `incomeDocTitle` / `incomeDocDescription` / `rtnFile`
  locale keys and add the RTN + payment-account keys in `en.json` and `es.json`.

## 4. Payment accounts sharing

- [x] 4.1 Load the project payment instructions in `reserve/index.jsx`
  (best effort, default first) and pass them through `ReserveWizard`.
- [x] 4.2 Render the "Transfer details" section in the documents step with the
  full account number and a per-account "Copy details" button, plus the empty
  state.
- [x] 4.3 Copy the shareable text via `navigator.clipboard` with success and
  error toasts.

## 5. Tests

- [x] 5.1 Update `ReserveWizard.test.jsx`: formatting, per-field blocking,
  RTN-row documents step, payload without `documents`.
- [x] 5.2 Update `reserveRules.test.js` for the new
  `validateRequiredDocuments` signature.
- [x] 5.3 Update `index.test.jsx`: digits-only identity/RTN body, accounts
  section with copy, `IDENTITY_DOCUMENTS_REQUIRED` mapping.

## 6. Verification

- [x] 6.1 Run `npm run verify` (lint + tests + build); all green.
- [x] 6.2 Update `documentation/` reservation guide (es/en) for the RTN-only
  documents step, the DNI/RTN formats and the payment-accounts share.
