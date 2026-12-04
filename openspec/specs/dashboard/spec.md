# Dashboard

## Purpose

Provide an authenticated landing view at `/` that summarizes activity and
offers role-appropriate quick actions.

## Requirements

### Requirement: Authenticated landing view

The application SHALL render a dashboard at `/` for authenticated users.

#### Scenario: Admin lands on the app

- **WHEN** an authenticated admin opens `/`
- **THEN** an action center is shown: overdue amounts, payments to approve,
  contracts to approve, and reservations without a contract
- **AND** each item links to its filtered list

#### Scenario: Seller lands on the app

- **WHEN** an authenticated seller opens `/`
- **THEN** the unified "Mi día" home is shown with today's collections
  (including collections awaiting approval), monthly sales, estimated
  commission, active clients, the referral link row and recent reservations

### Requirement: Unified seller home

The seller home SHALL be a single "Mi día" view that contains, in order: the
greeting header with quick actions, the monthly KPIs (sales, commission,
active clients, today's collections), the day list, the commission card, the
referral link row and the recent reservations list. The separate "Mi enlace"
screen SHALL NOT be linked from the seller navigation.

#### Scenario: Seller sees the unified home

- **WHEN** an authenticated seller opens `/`
- **THEN** one page shows the day list, the commission card, the referral link
  row and the recent reservations together
- **AND** no "Mi enlace" screen or navigation item is shown

### Requirement: Referral link row on the seller home

The seller home SHALL show a referral link row with the seller's public link,
a copy action, a WhatsApp share action and a QR action. The QR action SHALL
open a modal that renders the link QR with a PNG download action and a share
action. The row SHALL also expose an entry to the share-materials screen
(WhatsApp template, printable flyer, story sticker). The row SHALL show link
metrics: link visits, unique visitors, attributed reservations, conversion rate
and link commission (with the pending portion).

#### Scenario: Seller copies the link

- **WHEN** the seller selects "Copiar" on the link row
- **THEN** the referral URL is copied to the clipboard

#### Scenario: Seller opens the QR modal

- **WHEN** the seller selects the QR action
- **THEN** a modal opens with the link QR, a PNG download and a share action

#### Scenario: Seller opens materials

- **WHEN** the seller selects the materials entry on the link row
- **THEN** the share-materials screen opens with the WhatsApp template, the
  printable flyer and the story sticker, each with a download or share action

#### Scenario: Link without activity

- **WHEN** the seller's link has no visits yet
- **THEN** the metrics show zero values with an empty-state message instead of
  an error

### Requirement: Direct WhatsApp messages

WhatsApp actions SHALL compose the message at click time and open WhatsApp
(`wa.me`) with the prefilled text; there SHALL be no in-app message preview or
confirmation step. The payment reminder message SHALL include the client name,
project and lot, installment label and amount, the late fee when the
installment is overdue, and the project's bank accounts; it SHALL use the
client's phone when opening the chat. The referral share message SHALL include
the seller name and the referral link and SHALL let the seller pick the
recipient in WhatsApp.

#### Scenario: Seller sends a payment reminder

- **WHEN** the seller taps WhatsApp on a day-list row
- **THEN** WhatsApp opens on the client's chat with the reminder text already
  composed (installment, amount, late fee when overdue and bank accounts)
- **AND** no preview modal is shown in the app

#### Scenario: Seller shares the referral link

- **WHEN** the seller taps WhatsApp on the link row
- **THEN** WhatsApp opens with the share text already composed, including the
  seller name and the referral link

### Requirement: Day list states

The day list SHALL show one row per installment due today or overdue, with a
state chip: "Hoy" (with time), "Vencido" (with elapsed time and a late-fee
chip) and "En revisión" once the seller has registered the collection and it
awaits approval. "En revisión" rows SHALL NOT offer the register action again.

#### Scenario: Row registered moves to En revisión

- **WHEN** the seller registers a collection for a due installment
- **THEN** the row shows the "En revisión" chip and no register action
- **AND** the pending count and today's collections KPI stop counting it

#### Scenario: Overdue row

- **WHEN** an installment's due date has passed without an approved payment
- **THEN** the row shows "Vencido" with the elapsed time and a late-fee chip
  with the moratory interest amount

### Requirement: Day list empty state

The day list SHALL show an empty state when the seller has no installments due
today, overdue installments or collections in review.

#### Scenario: No collections today

- **WHEN** the seller has no installments due today
- **THEN** the day list shows an empty-state message instead of rows

### Requirement: Commission card with hidden accumulated

The commission card SHALL show the month commission split into pending
approval and paid this month with a progress bar, and the 2026 accumulated
commission hidden by default. An eye toggle SHALL reveal or hide the
accumulated value; the hidden state SHALL persist for the seller.

#### Scenario: Accumulated is hidden by default

- **WHEN** the seller opens the home for the first time
- **THEN** the 2026 accumulated shows masked and an eye control is visible

#### Scenario: Seller reveals the accumulated

- **WHEN** the seller activates the eye control
- **THEN** the accumulated value is shown in place of the mask

### Requirement: Recent reservations with origin

The recent reservations list SHALL show the seller's latest reservations
(most recent first) with client, lot/project, amount, origin ("Enlace" or
"Directo"), status and date.

#### Scenario: Origin is shown

- **WHEN** a reservation was created through the seller's referral link
- **THEN** its row shows origin "Enlace"; otherwise "Directo"

### Requirement: Unified seller home on mobile

The seller home SHALL provide a single-column mobile layout that keeps the day
list, commission card, link row and recent reservations usable at small
widths.

#### Scenario: Seller opens the home on a phone

- **WHEN** the viewport is a small mobile width
- **THEN** the home renders one column with stacked cards and tappable rows

### Requirement: Seller quick actions

The seller's **My day** header SHALL offer **Registrar cobro** and **New
reservation** actions. **Registrar cobro** SHALL open the register-collection
right-side panel. **New reservation** SHALL open the projects list so the
seller can choose an available lot. The **Create client** action SHALL remain
available from the Clients view.

#### Scenario: Seller starts a reservation

- **WHEN** a seller selects **New reservation**
- **THEN** the projects list opens to choose a lot

#### Scenario: Seller opens the collection panel

- **WHEN** a seller selects **Registrar cobro**
- **THEN** the register-collection right-side panel opens

#### Scenario: Seller adds a client

- **WHEN** a seller selects **Create client** in the Clients view
- **THEN** the historical client form opens

### Requirement: Data loading and error states

The dashboard SHALL show a loading state while data is fetched and a message
when loading fails, without crashing the page.

#### Scenario: Dashboard API failure

- **WHEN** a dashboard data request fails
- **THEN** the page shows an error message
- **AND** the rest of the app remains usable
