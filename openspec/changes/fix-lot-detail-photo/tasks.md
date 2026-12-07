## 1. Lot details sheet

- [x] 1.1 In `src/features/projects/components/lots/LotDetailsModal.jsx`, accept an optional `projectId` prop and add it to prop types
- [x] 1.2 When the lot has an id and no `cover_photo_url`/`photo_url`/`photos`, load the lot photos with `projectsApi.listLotPhotos(projectId || lot.project_id, lot.id)` in an effect keyed on `[projectId, lotId, hasPhotoData]`, guarding against out-of-order responses with a cleanup/active flag
- [x] 1.3 Render the first photo of the response (`photos`/`data` array, position order) as the header image via `mediaUrl`; keep the gradient + house-icon placeholder while loading, on error, and when the lot has no photos
- [x] 1.4 Keep the current cover derivation (`cover_photo_url || photo_url || photos?.[0]?.url`) as the primary source and never fall back to the project cover photo

## 2. Callers

- [x] 2.1 In `src/features/projects/pages/lots/index.jsx`, pass `projectId` to `LotDetailsModal`
- [x] 2.2 In `src/features/contracts/pages/detail/index.jsx`, pass `contract.project_id` to `LotDetailsModal`

## 3. Tests

- [x] 3.1 In `src/features/projects/components/lots/LotDetailsModal.test.jsx`, mock `../../api` (`projectsApi.listLotPhotos`)
- [x] 3.2 Cover: lot without photo data loads photos and renders the first photo as an image; empty or failed response keeps the house placeholder; lot with photo data does not call `listLotPhotos`

## 4. Verification

- [x] 4.1 Run `npm run verify` (lint + test:run + build)
- [x] 4.2 Manually verify as admin and seller: open a lot detail from `/projects/:id/lots` and confirm the lot photo shows (or the house placeholder when the lot has none), and that the project cover photo is never used
