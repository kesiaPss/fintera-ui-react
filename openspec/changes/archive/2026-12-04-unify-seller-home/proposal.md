## Why

The seller currently works across two places: the "Mi día" home (KPIs, today's
collections) and a separate "Mi enlace" screen (referral link, QR, stats).
Splitting the two surfaces forces the seller to jump between screens to do their
daily job, and the referral data the seller needs most (visits, conversion,
commission from the link) lives away from the daily view. The unified design is
`12c - Inicio unificado · Propuesta` in `documentation/design/fintera-redesign.pen`.

## What Changes

- **Unify the seller home**: the "Mi día" home absorbs the referral link row
  (URL, copy, WhatsApp, QR) with five link metrics (visits, unique visitors,
  reservations, conversion, link commission) and recent reservations with an
  `ORIGEN` column (Enlace / Directo).
- **Remove the "Mi enlace" screen entirely**: page, route, sidebar item and
  related locales are deleted; materials (`12n`) are reachable from the link row
  and the QR opens a dedicated modal (`12q`) with download/share.
- **Direct WhatsApp messages**: tapping WhatsApp composes the message at click
  time (client, lot, installment, late fee, project bank accounts for payment
  reminders; name, seller and link for the referral share) and opens
  `wa.me` with the prefilled text. **BREAKING**: the message-preview modals
  (`12d`, `12o`) are not implemented; there is no preview step.
- **Register collection becomes a right-side panel** (`12p`) replacing the
  current dialog: context row, expected amounts (installment + late interest),
  received amount (partial allowed, hint shown), transfer-only method, payment
  date and reference, receipt upload, optional note, and an "applies to /
  balance after payment" summary. The payment stays "En revisión"; the balance
  is unchanged until an admin approves. **BREAKING**: sellers can now enter a
  partial received amount (previously receipt-upload only).
- **Day list states**: rows show Hoy / Vencido (with late-fee chip) / En
  revisión after the seller registers a collection; empty states for no
  collections today, link without activity, and no reservations.
- **Commission card**: month commission with approved/pending split, progress
  bar, and 2026 accumulated hidden by default behind an eye toggle.
- **Mobile layout** for the unified home (`12c m`).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `dashboard`: seller home becomes the unified view (link row with QR modal and
  materials entry, direct WhatsApp deep links, day list with En revisión
  state, commission card with hidden accumulated, recent reservations with
  origin, empty states, mobile layout). Removes any seller home requirement
  that assumed the separate referral screen.
- `navigation-shell`: the seller navigation no longer contains a "Mi enlace"
  item; the unified home is the single entry point for referral data.
- `collections`: the register-collection surface becomes a right-side panel
  with received amount (partial allowed), method, date, reference, receipt and
  note, keeping the "En revisión" result, audited actor and unchanged balance.

Note: the retired "Mi enlace" screen belongs to the still-active change
`seller-referrals-and-assignments` (capability `seller-referrals`, not yet
archived into `openspec/specs`). When archiving, its "Mi enlace" screen
requirement must be superseded by this change.

## Impact

- `src/features/dashboard` (seller home), `src/features/seller`
  (`RegisterCollectionDialog` → right panel, `SellerReferralCard`,
  `ReferralMetrics`), `src/features/seller/pages/referral` (deleted) and its
  route in `src/routes.jsx`, seller navigation config, shared UI primitives for
  the right panel.
- New shared helper to compose WhatsApp deep links (`wa.me` / `api.whatsapp.com`
  with prefilled text) fed by project bank-account data.
- API: link stats need unique visitors and conversion; today's collections need
  computed late fee; commission accumulated endpoint (hidden by default).
- Locales: new strings in `src/locales/en.json` / `es.json`; removed strings for
  the deleted screen and dialog.
- Designs: `documentation/design/fintera-redesign.pen` frames `12c`, `12c b`,
  `12c m`, `12p`, `12n`, `12q`.
