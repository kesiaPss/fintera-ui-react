## 1. Navigation and route retirement

- [x] 1.1 Remove "Mi enlace" from the seller navigation config and update seller nav tests
- [x] 1.2 Delete `src/features/seller/pages/referral`, its route in `src/routes.jsx` and add a redirect from `/vendedor/enlace` to the seller home
- [x] 1.3 Remove referral-screen-only locale keys and add new keys (en/es) for the unified home, QR modal, materials entry and WhatsApp templates

## 2. Unified seller home

- [x] 2.1 Extend the seller home API payload: link stats (visits, uniques, reservations, conversion, link commission with pending split), today's installments with due state, late fee, client phone and review state, recent reservations with origin, and accumulated commission behind an explicit flag
- [x] 2.2 Build the referral link row (`SellerLinkRow`): URL + copy, WhatsApp share (deep link), QR button, materials entry and the five link metrics
- [x] 2.3 Build the QR modal with QR render, PNG download and share actions
- [x] 2.4 Build the day list: state chips (Hoy / Vencido + mora chip / En revisión), register and WhatsApp actions per row, no register action on En revisión rows, pending count consistent with rows
- [x] 2.5 Build the commission card: approved/pending split, progress bar, accumulated masked by default with persistent eye toggle
- [x] 2.6 Build recent reservations list with client, lot/project, amount, ORIGEN chip, status and date, sorted most recent first
- [x] 2.7 Add the three empty states (no collections, link without activity, no reservations) with a shared empty-state presentation
- [x] 2.8 Mobile single-column layout for the unified home
- [x] 2.9 Update/extend SellerDashboard tests: sections render, counts consistent, WhatsApp opens wa.me with composed text, eye toggle persists, empty states

## 3. WhatsApp message helper

- [x] 3.1 Create `src/shared/utils/whatsapp.js` (build wa.me URLs from template + variables, i18n-aware) with unit tests
- [x] 3.2 Compose the payment reminder (client, lot, installment, amounts, mora, bank accounts) and the referral share (seller name + link) from the same helper

## 4. Register-collection right panel

- [x] 4.1 Replace `RegisterCollectionDialog` with a right-anchored panel (full-screen sheet on mobile) using the shared overlay primitives, keeping the receipt upload logic
- [x] 4.2 Add panel fields per `12p`: context row, expected amounts (installment + late interest + total), received amount prefilled with partial hint, transfer-only method, payment date/reference, optional note, applies-to + balance-after summary
- [x] 4.3 Wire submit: create the collection record (amount, method, date, reference, note) + receipt upload for the same payment id; keep "En revisión" result, unchanged balance and audit event
- [x] 4.4 Add the panel's secondary WhatsApp reminder action (same helper as 3.2)
- [x] 4.5 Update/extend collections tests: full and partial submit payloads, panel context rendering, balance summary, WhatsApp action, audit unchanged

## 5. Verification

- [x] 5.1 Update `documentation/` seller feature docs to describe the unified home and the retired screen
- [x] 5.2 Run `npm run verify` (lint + tests + build) and fix regressions
