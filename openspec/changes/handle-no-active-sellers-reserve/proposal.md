# Handle the "No Active Sellers" Rejection in the Back-Office Reserve Wizard

## Why

FinteraAPI is making `contracts.seller_id` a required field. As part of that
change, reservation creation is rejected with `503 NO_ACTIVE_SELLERS` when no
active sellers exist. The back-office reserve wizard
(`/projects/:id/lots/:lot_id/contracts/create`) creates reservations against
that endpoint, but today it renders raw API error strings and its seller step
still offers automatic assignment when the seller list is empty — a submission
that is now guaranteed to fail.

## What Changes

- Expose the API error `code` on rejected `apiClient` responses so callers can
  branch on machine-readable codes instead of message text.
- Show a dedicated message when the reserve wizard submission is rejected with
  `NO_ACTIVE_SELLERS`, instead of the raw backend string or the generic
  creation error.
- When the seller list loads successfully but is empty, disable the automatic
  option so the wizard cannot be submitted without a assignable seller.

## Capabilities

### Modified Capabilities

- `projects`: reservation creation explains the no-sellers rejection and
  cannot be submitted when no seller can be assigned.

## Impact

- `src/lib/apiClient.js`
- `src/features/projects/pages/reserve/index.jsx`
- `src/features/projects/pages/reserve/SellerQuestion.jsx`
- `src/locales/en.json`, `src/locales/es.json`
- Coordination: consumes the FinteraAPI change `require-contract-seller`
  (`503 NO_ACTIVE_SELLERS`). The customer portal has its own change
  (`handle-no-active-sellers-reservation` in FinteraWeb).
