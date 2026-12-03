# add-client-data-cache Delta Specs

## ADDED Requirements

### Requirement: Repeat reads within the TTL reuse cached data

When a component requests API data that the application fetched within the
configured freshness window for the same endpoint and parameters, the
application SHALL serve the cached result without an additional network
request, and SHALL refetch after the window expires.

#### Scenario: Navigate back to a recently viewed list

- **WHEN** a user leaves the projects list and returns within the configured
  TTL
- **THEN** the list renders immediately from cache and a background refresh
  updates it when the response arrives

#### Scenario: TTL expired

- **WHEN** the same list is opened after the TTL has elapsed
- **THEN** the application fetches fresh data before rendering (or shows the
  stale copy only if stale-while-revalidate is configured)

### Requirement: Identical concurrent requests are deduplicated

While a request for the same endpoint and parameters is in flight, the
application SHALL reuse that in-flight request rather than issuing duplicates.

#### Scenario: Two components mount together

- **WHEN** the notifications bell and another consumer request
  `GET /api/v1/notifications` with identical params simultaneously
- **THEN** exactly one network request is made and both consumers receive the
  same payload

### Requirement: Writes invalidate affected data

After a successful mutation, the application SHALL discard cached reads for
the affected resource so the next request refetches, independently of the
service worker cache.

#### Scenario: Create a project then reopen the list

- **WHEN** a user creates a project and navigates to the projects list
- **THEN** the list shows the new project (the cached pre-write response is
  not served)

### Requirement: Cached reads never mask errors

When a background refresh fails, the application SHALL keep displaying the
last known good data and surface a non-blocking error indication; when no
cached data exists, the normal error state applies.

#### Scenario: Offline with cached data

- **WHEN** a background refresh fails and cached data exists
- **THEN** the previously loaded content stays visible and an error affordance
  (e.g., toast or inline banner) reports the refresh failure
