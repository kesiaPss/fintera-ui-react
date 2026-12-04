# Seller Home

`/` renders a single "Mi día" home for sellers. It replaces the previous split
between the day dashboard and the separate "Mi enlace" screen, which no longer
exists (`/vendedor/enlace` redirects to `/`).

## Sections

| Section | Data |
| --- | --- |
| KPIs | sales this month, commission this month, active clients, collections today |
| Tu día | installments due today, overdue and in review, with register and WhatsApp actions |
| TU ENLACE | link URL, copy, WhatsApp share, QR modal, materials entry and five metrics |
| Comisión | pending approval, paid this month, progress bar and 2026 accumulated (hidden by default) |
| Reservas recientes | latest reservations with origin (Enlace / Directo), status and date |

## Data sources

- Seller stats: `GET /api/v1/dashboard/seller`.
- Day rows: `GET /api/v1/contracts` `next_payment` per contract (same payload as
  the collections workspace, no per-contract detail calls).
- Link: `GET /api/v1/vendedor/referrals`.
- Recent reservations: `GET /api/v1/vendedor/referrals/reservations`.

Rows are derived client-side: `next_payment` whose due date is today or earlier,
plus submitted payments (`En revisión`). Date-only due dates are compared by
their UTC calendar day so Honduras (UTC-6) does not mark them overdue early.

## WhatsApp

There is no in-app message preview. Tapping WhatsApp composes the text and opens
`wa.me` with it prefilled:

- **Payment reminder** uses the client phone, installment label, project/lot,
  amount, late fee when overdue, and the project's bank accounts
  (`payment-instructions`).
- **Link share** uses the seller name and referral URL; WhatsApp asks for the
  recipient.

The helper lives in `src/shared/utils/whatsapp.js`; templates live under
`sellerHome.whatsapp*` in the locales.

## States

- `Hoy`, `Vencido` (with late-fee chip) and `En revisión` (no register action).
- Empty states for no collections today, link without activity and no
  reservations.
- The accumulated commission is masked with `L ••••••` until the seller taps the
  eye; the choice persists in `localStorage`
  (`fintera.seller.accumulated-visible`).

## Mobile

The layout is single column below `sm`; KPI cards stack 2×2 and the link metrics
reflow to two columns. The register-collection panel becomes a full-screen
right-side sheet (`Dialog side="right"`).

## Materials

The link row opens a materials dialog with the WhatsApp template (copy / open)
and the link QR (download PNG / share). Printable flyer and story sticker
exports are not implemented yet; they need a print/asset pipeline.

## Tests

- `src/features/dashboard/pages/SellerDashboard.test.jsx`
- `src/shared/utils/whatsapp.test.js`
- `src/shared/sidebar/Sidebar.test.jsx`, `src/shared/layout/BottomNav.test.jsx`
