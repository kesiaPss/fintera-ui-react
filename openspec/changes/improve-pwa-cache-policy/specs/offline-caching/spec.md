# improve-pwa-cache-policy Delta Specs

## ADDED Requirements

### Requirement: Offline cold start serves app fonts and icons

The service worker SHALL precache the bundled web fonts (`woff2`) and site
icons (`ico`, `webp`, PNG) so a first load without network renders with the
intended typography and iconography.

#### Scenario: Offline first load

- **WHEN** an installed client opens the app with the network disabled
- **THEN** the bundled Inter/Urbanist fonts and the favicon load from the
  precache instead of falling back to system fonts

### Requirement: Uploaded image formats are runtime-cached

The service worker SHALL cache-control (`StaleWhileRevalidate`) GET responses
whose URL ends in `png`, `jpg`, `jpeg`, `gif`, `svg`, `webp`, `avif`, or `ico`,
regardless of letter case, with a bounded cache (at most 60 entries, 30-day
expiration).

#### Scenario: Uploaded WebP logo

- **WHEN** the sidebar loads a branding logo stored as `/uploads/…/logo.webp`
- **THEN** the image is served from the image cache on repeat visits

#### Scenario: Cache stays bounded

- **WHEN** more than 60 distinct images have been cached
- **THEN** older entries are evicted rather than growing Cache Storage without
  limit

### Requirement: Binary downloads bypass runtime caching

The service worker SHALL NOT store report exports (`/api/v1/reports/*_export`),
report PDFs (`/api/v1/reports/*_pdf`), payment receipts
(`/api/v1/payments/{id}/download_receipt`), historical-sales evidence
(`/api/v1/historical_sales/{id}/evidence`, including `?download=1`), or
identity-document files (`/api/v1/identity_documents/…`) in any runtime cache;
they are always fetched from the network.

#### Scenario: Downloading a contract PDF does not evict JSON

- **WHEN** a user downloads a contract PDF and the API cache was nearly full
- **THEN** the PDF is not written to the API cache and cached JSON lists are
  preserved

#### Scenario: Commission list JSON remains cacheable

- **WHEN** `GET /api/v1/reports/commissions` succeeds
- **THEN** the response may still be stored in the short-lived API cache (only
  export/PDF report endpoints are excluded)

### Requirement: Successful writes clear the API cache

After any successful (2xx) non-GET request issued through the shared API
client, the application SHALL clear the service worker's short-lived API
cache. The purge is best effort: when Cache Storage is unavailable or fails,
requests continue normally.

#### Scenario: Create a project, then lose connectivity

- **WHEN** a user creates a project successfully and the network drops before
  the projects list is fetched again
- **THEN** the offline fallback does not serve a projects list from before the
  write

#### Scenario: Failed write keeps the cache

- **WHEN** a write fails with a 4xx or 5xx status
- **THEN** the API cache is left untouched

#### Scenario: Cache Storage unavailable

- **WHEN** the browser blocks Cache Storage access during a purge
- **THEN** the write still resolves and no unhandled error surfaces to the UI
