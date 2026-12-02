# Tasks — Handle the "No Active Sellers" Rejection in the Reserve Wizard

## 1. API client

- [x] 1.1 In `src/lib/apiClient.js`, include `code: data.code ?? null` on the rejected error object; verify existing error tests still pass.

## 2. Reserve wizard

- [x] 2.1 In `src/features/projects/pages/reserve/index.jsx`, branch the submit `catch` on `NO_ACTIVE_SELLERS` and show `t("reservations.errorNoSellers")`.
- [x] 2.2 In `src/features/projects/pages/reserve/SellerQuestion.jsx`, disable the automatic option (with the explanatory note) when the seller list is empty and not in an error state; keep it enabled on load failure. The wizard also blocks advancing while no seller can be assigned.
- [x] 2.3 Add `reservations.errorNoSellers` to `src/locales/es.json` and `src/locales/en.json`; update `sellerAssignments.noSellers` copy in both.

## 3. Tests

- [x] 3.1 Extend the reserve page test: a `NO_ACTIVE_SELLERS` rejection renders the dedicated message.
- [x] 3.2 Extend `SellerQuestion.test.jsx`: empty list disables automatic; error state keeps it enabled.

## 4. Verification

- [x] 4.1 Run `npm run verify` (lint + tests + build); all green.
- [x] 4.2 Update `documentation/` if any page describes the reserve wizard's seller step or error handling; confirm `src/features/docs/content/{es,en}` needs no change.
