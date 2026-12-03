# Design: payments link to the contract schedule

## Context

The payments list (`src/features/payments/pages/index.jsx`) renders a desktop
`Table` and a mobile `PaymentItem` card. Rows carry `contract.guid` (or the flat
`contract_guid`) from the API, but the table has no contract column and no row
click. The contract detail page reads the active tab from `?tab=` and accepts
`cronograma` (`src/features/contracts/pages/detail/index.jsx`), so no new route
or modal is needed.

## Goals / Non-Goals

- Goal: one click from a payment to its contract's schedule.
- Goal: the list shows a contract reference that navigates to the contract.
- Non-Goal: changing the contracts API or the schedule components.

## Decisions

### 1. Deep-link to the existing contract schedule tab

`contractSchedulePath(guid)` builds `/contracts/:guid?tab=cronograma`. The
contract detail page already validates `tab` and renders `PaymentSchedulePanel`
for `cronograma`, so navigation reuses the existing page without route changes.

### 2. Row click and contract column have distinct destinations

- The **Contract** column links to `/contracts/:guid` (contract overview) so the
  reference behaves like an entity link.
- Clicking the payment itself opens the schedule tab, matching "a payment opens
  its cronograma".

Action buttons stop propagation so approve/reject/review do not navigate.

### 3. Mobile keeps the payment detail reachable

The mobile card click navigates to the schedule (same as desktop). A new
**Review** button opens `PaymentDetailModal`, preserving receipt and approval
access that previously came from the card click.

### 4. Dialog clicks cannot navigate

Payment modals render through `createPortal` under the card, so clicks inside
them do not bubble to the card/row handler. Buttons also stop propagation.

### 5. Missing contract

Payments without `contract.guid` / `contract_guid` render `—`, skip navigation,
and keep the row non-interactive in practice.
