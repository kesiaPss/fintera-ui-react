## Context

The lot detail sheet (`src/features/projects/components/lots/LotDetailsModal.jsx`)
derives its header image only from fields on the lot object it receives:
`cover_photo_url || photo_url || photos?.[0]?.url`. The project lots list
(`src/features/projects/pages/lots/index.jsx`) passes the raw row from
`GET /api/v1/projects/:id/lots`, which carries none of those fields, so the
sheet always renders the gradient + house-icon placeholder. The lot's photos do
exist and are served by `GET /api/v1/projects/:id/lots/:lot_id/photos` — the
same endpoint the lot edit page uses through `LotPhotosPanel`.

The sheet is also opened from the contract detail page
(`src/features/contracts/pages/detail/index.jsx`) with a lot fetched via
`projectsApi.getLot`, which has the same gap.

## Goals / Non-Goals

**Goals:**

- The sheet shows the lot's own cover photo (first photo in position order).
- No photo on the lot → keep the existing gradient + house icon placeholder.
- Never fall back to the project's cover photo.
- Fix both entry points (lots list and contract detail) with one change.

**Non-Goals:**

- No backend changes (no new fields in the lots list response).
- No changes to photo management (upload/reorder/cover) in the edit page.
- No photo display changes for `LotCard` or the project carousel.

## Decisions

- **Load photos inside the sheet, not in the pages.**
  `LotDetailsModal` fetches the lot photos itself when the incoming lot object
  has no photo data, via `projectsApi.listLotPhotos(projectId, lotId)`.
  - Why: it fixes both callers at once and keeps the fetch close to the
    consumer. Alternative considered — fetching in each page on "Ver" click and
    merging into the lot object — requires duplicating logic in two pages and
    pollutes the list state.
- **`projectId` becomes an optional prop.** The lots list already has it from
  the route (`useParams`); contract detail has `contract.project_id`. When the
  prop is absent the sheet may fall back to `lot.project_id` if present, but no
  fetch happens without an id. Optional so existing usages and tests do not
  break.
- **Fetch condition:** only when the lot has an id and none of
  `cover_photo_url` / `photo_url` / `photos` is present. This keeps list
  responses that already include photo data free of extra requests.
- **Photo selection:** first photo of the response (`photos` or `data` array)
  in position order — the backend already returns them sorted, and
  `PhotoGalleryManager` treats the first as the cover. Use `url` (mediaUrl-
  resolved) for the header image.
- **Failure is silent:** while loading and on error the sheet renders the
  current gradient + house icon placeholder; the rest of the detail (facts,
  price, actions) renders normally. No new error UI or toast, matching the
  current placeholder-first design.
- **Effect lifecycle:** effect keyed on `[projectId, lotId, hasPhotoData]`;
  `active` flag (or cleanup) guards against out-of-order responses when the
  sheet is reopened with another lot.

## Risks / Trade-offs

- [One extra HTTP request per sheet open for lots without photo data] →
  acceptable: single cached-able GET, only when the row lacks photo fields, and
  smaller than refactoring the backend to embed a cover in the list response.
- [Seller role could lack permission on the photos endpoint] → the endpoint is
  already used by the lot edit page for the same roles, so no new permission
  surface; failures degrade to the placeholder anyway.
- [Reopening the sheet quickly could race fetches] → guarded by cleanup/active
  flag in the effect.

## Migration Plan

Pure frontend change on one branch; no data migration. Rollback is reverting
the branch.
