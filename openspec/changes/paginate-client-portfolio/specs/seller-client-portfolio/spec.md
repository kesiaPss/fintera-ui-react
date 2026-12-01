## ADDED Requirements

### Requirement: Portfolio pagination

The system SHALL show at most 20 clients per page in the client portfolio and
SHALL request only the displayed page from the server, for both a single seller
and the unfiltered list. The page SHALL offer pagination controls with the
current range and the total number of matching clients. Changing the search term
or the seller filter SHALL return the list to page 1. The header subtotal SHALL
count the whole filtered portfolio, not only the visible page.

#### Scenario: More clients than one page

- **WHEN** a seller's filtered portfolio has more than 20 clients
- **THEN** only the requested page of 20 rows is rendered
- **AND** the pagination control shows the current range and the total

#### Scenario: Opening another page

- **WHEN** the admin selects page 2
- **THEN** the request asks the server for page 2 with a page size of 20
- **AND** the table renders that page's clients

#### Scenario: Filter returns to the first page

- **WHEN** the admin changes the search term or the seller filter while on a
  later page
- **THEN** the next request asks for page 1

#### Scenario: Subtotal spans the portfolio

- **WHEN** a filtered portfolio has 45 clients spread over three pages
- **THEN** the header subtotal reports 45 clients regardless of the visible page

### Requirement: Reassignment uses the whole portfolio

Opening the reassignment flow SHALL load the seller's whole matching portfolio,
not only the visible page, so the sheet can default to all clients selected. If
the portfolio is larger than the maximum page size, the system SHALL walk the
remaining pages until the reported total is collected.

#### Scenario: Reassigning from a paginated list

- **WHEN** the admin opens the reassignment sheet from a portfolio with more
  than 20 clients
- **THEN** the checklist contains every client of the seller
- **AND** all of them are selected by default
