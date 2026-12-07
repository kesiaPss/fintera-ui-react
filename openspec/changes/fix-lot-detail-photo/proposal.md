## Why

The lot detail sheet opened from the project lots list never shows a photo: the
lots list response does not include lot photo fields, so the sheet always
renders the gradient placeholder even when the lot has photos (which are only
loaded by the lot edit page). Users with admin and seller accounts can upload
lot photos but cannot see them when viewing lot details.

## What Changes

- The lot detail sheet shows the lot's own photo (first photo in position
  order, i.e. the lot's cover photo) when the incoming lot object does not
  already carry a photo.
- To do this, the sheet loads the lot's photos from the existing
  `GET /api/v1/projects/:project_id/lots/:lot_id/photos` endpoint when the lot
  object has no photo data.
- The sheet never falls back to the project's cover photo: only the lot's own
  photo is shown.
- When the lot has no photo at all, the existing gradient placeholder with the
  house icon stays as-is.
- The pages that open the sheet (project lots list and contract detail) pass
  the project id so the sheet can load the lot photos.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `projects`: The "Lot detail is a sheet" requirement now also specifies that
  the sheet shows the lot's own photo, loading it from the lot photos endpoint
  when the lot object carries no photo, and keeps the placeholder when the lot
  has none.

## Impact

- `src/features/projects/components/lots/LotDetailsModal.jsx` — loads lot
  photos and renders the cover photo or the existing placeholder.
- `src/features/projects/pages/lots/index.jsx` and
  `src/features/contracts/pages/detail/index.jsx` — pass `projectId` to the
  sheet.
- `src/features/projects/components/lots/LotDetailsModal.test.jsx` — new
  coverage for the photo loading behavior.
- No API changes: uses the existing lot photos endpoint already used by
  `LotPhotosPanel` on the lot edit page.
