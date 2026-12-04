## Context

The seller home lives in `src/features/dashboard` (SellerDashboard with
`SellerKpis` and a referral card) and the referral screen in
`src/features/seller/pages/referral` with `SellerReferralCard` /
`ReferralMetrics`. Registering a collection today opens
`src/features/seller/components/RegisterCollectionDialog.jsx`, which only
uploads a receipt for the `next_payment` returned by the contract list. Bank
accounts and payment instructions are per project
(`openspec/specs/bank-accounts`). Designs: `12c`, `12c b`, `12c m`, `12q`,
`12p`, `12n` in `documentation/design/fintera-redesign.pen`.

## Goals / Non-Goals

**Goals:**
- One seller home component tree that renders the four sections of `12c`.
- Delete the referral screen and its route without losing its data surfaces.
- Direct WhatsApp deep links with no preview step.
- Register-collection right-side panel with partial amounts.

**Non-Goals:**
- Changing admin approval flow, balances or commission rules.
- Automatic (scheduled) reminders; the seller still sends each message.
- Changes to the customer portal or the reservation flow.

## Decisions

- **Reuse, don't duplicate**: keep `SellerKpis` and rebuild the referral card
  as a full-width link row (`SellerLinkRow`) that absorbs `ReferralMetrics`
  data; delete the referral page instead of keeping it as a detail view.
- **WhatsApp links**: a single shared helper (`src/shared/utils/whatsapp.js`)
  that builds `https://wa.me/<phone>?text=` / `https://wa.me/?text=` URLs from
  a template + variables; templates live per feature (dashboard reminder,
  collections panel, referral share) and are i18n-aware. The reminder template
  receives the installment, amounts (formatted HNL) and the project's bank
  accounts, which the day-list payload must include.
- **Right panel over modal**: implement the register-collection panel on the
  existing shared overlay primitives (`src/shared/overlays`) as a right-anchored
  panel (desktop) that becomes a full-screen sheet on mobile; reuse the dialog's
  receipt upload logic unchanged.
- **Day list from one payload**: extend the seller home endpoint to return
  today's installments with due state, late fee, client phone, and the review
  state for registered collections, so the home renders without per-contract
  detail calls (same principle as `next_payment`).
- **Accumulated commission**: return the accumulated value only with an explicit
  query flag (`include_accumulated=1`); the UI keeps it masked locally after the
  first reveal (localStorage), so the value is not sent unless requested.
- **Retired route**: remove `/vendedor/enlace` and add a redirect to `/` in the
  route table rather than keeping a redirect page.
- **Empty states**: shared `EmptyState` presentation with icon, title and
  description, used for the three cases (`12c b`).

## Risks / Trade-offs

- **Direct WhatsApp** means the seller can edit the text before sending; the
  composed text is best-effort formatting and will not match the pixel-perfect
  preview we removed — accepted by product decision.
- **Partial amounts** shift data-entry responsibility to sellers; admins still
  approve and set the effective amount, so risk is limited to review load.
- **Late fee rounding**: the reminder and the panel must show the same mora
  value; both read it from the same API field, never computed in the client.
