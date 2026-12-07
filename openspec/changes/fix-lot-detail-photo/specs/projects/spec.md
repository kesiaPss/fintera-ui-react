## MODIFIED Requirements

### Requirement: Lot detail is a sheet

The system SHALL open a lot detail with status, dimensions, area, price,
holder and actions (Reservar/Editar/Ver contrato), not a full page. The sheet
SHALL display the lot's own photo, loaded from the lot photos endpoint when the
lot object carries no photo data, and SHALL never fall back to the project's
cover photo. When the lot has no photo, the sheet SHALL keep its gradient
placeholder.

#### Scenario: Available lot can be reserved

- **WHEN** a lot is available
- **THEN** the detail offers a "Reservar" action

#### Scenario: Lot with photo data in the list response

- **WHEN** the lot detail is opened and the lot object already includes a
  photo (`cover_photo_url`, `photo_url` or `photos`)
- **THEN** the sheet shows that photo without calling the lot photos endpoint

#### Scenario: Lot without photo data in the list response

- **WHEN** the lot detail is opened and the lot object carries no photo data
- **THEN** the sheet loads the lot photos from
  `GET /api/v1/projects/:project_id/lots/:lot_id/photos` and shows the first
  photo in position order

#### Scenario: Lot with no photos at all

- **WHEN** the lot detail is opened and the lot has no photos
- **THEN** the sheet keeps the gradient placeholder with the house icon

#### Scenario: Lot photos endpoint fails

- **WHEN** loading the lot photos fails
- **THEN** the sheet keeps the gradient placeholder with the house icon and the
  rest of the lot detail renders normally
