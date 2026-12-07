## Purpose

Gives admins full-ranking views of seller sales and project growth that the
Analytics cards cannot show because they cap their lists, reachable from the
cards' `Ver todos →` links.

## ADDED Requirements

### Requirement: Sellers ranking page

The system SHALL provide an admin-only `/analytics/sellers` page listing
every seller with contracted amount and approved-contract count for a
selected range and project filter, sorted by contracted amount descending,
reachable from the `Ventas por vendedor` card's `Ver todos →` link.

#### Scenario: Open full seller ranking

- **WHEN** an admin clicks `Ver todos →` on the seller card
- **THEN** `/analytics/sellers` opens showing all sellers for the same
  range and project filter, highest contracted amount first

#### Scenario: Non-admin access

- **WHEN** a user without the admin role navigates to `/analytics/sellers`
- **THEN** the route guard blocks access the same way as `/analytics`

#### Scenario: Empty ranking

- **WHEN** the range has no contracted sales for any seller
- **THEN** the page shows the no-data empty state instead of an empty table

### Requirement: Growth ranking page

The system SHALL provide an admin-only `/analytics/growth` page listing
every project with its growth percentage against the same range of the
previous year, sorted descending, reachable from the `Crecimiento por
proyecto` card's `Ver todos →` link.

#### Scenario: Open full growth ranking

- **WHEN** an admin clicks `Ver todos →` on the growth card
- **THEN** `/analytics/growth` opens showing every project with its growth
  against the previous year for the selected range

#### Scenario: Project without previous-year data

- **WHEN** a project has no data in the comparison range
- **THEN** its row shows `+0.0%` and sorts with the zero-growth projects,
  between the positive and the negative ones, instead of a neutral message

### Requirement: Ranking navigation context

Both ranking pages SHALL state the effective range in their header, SHALL
offer a way back to `/analytics`, and SHALL keep the sidebar `Análisis`
entry highlighted while open.

#### Scenario: Back to analytics

- **WHEN** the user activates the back affordance on a ranking page
- **THEN** they return to `/analytics`
