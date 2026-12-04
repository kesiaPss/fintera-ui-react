# Authentication delta spec

## ADDED Requirements

### Requirement: Admin impersonation session swap

When an authenticated admin starts an impersonation, the application SHALL
replace the current session with the impersonated user's session in the same
browser tab, keeping the admin session recoverable for the duration of the tab
session.

#### Scenario: Session swap is visible

- **WHEN** impersonation starts successfully
- **THEN** the signed-in identity shown throughout the app becomes the
  impersonated user
- **AND** a persistent indicator identifies the session as an impersonation and
  names the impersonated user

#### Scenario: Return to admin restores the previous session

- **WHEN** the admin activates "return to admin" while impersonating
- **THEN** the previously stored admin session becomes active again without
  re-authentication
- **AND** the impersonation indicator disappears
- **AND** the app navigates back to the users page

#### Scenario: Restored admin session is still usable

- **WHEN** the admin session is restored and its access token has expired
- **THEN** the app refreshes it using the stored refresh token before serving
  the admin session

#### Scenario: Impersonated data never leaks to the admin session and vice versa

- **WHEN** the session is swapped for impersonation or restored to the admin
- **THEN** all cached API responses from the previous identity are discarded
- **AND** subsequent requests display only data fetched with the active
  session's credentials

#### Scenario: Impersonation is single-level

- **WHEN** a user is impersonating another user
- **THEN** the app does not offer the ability to impersonate anyone else

### Requirement: Impersonation ends with the session

Signing out while impersonating SHALL end both the impersonated session and the
stored admin session; closing the browser tab SHALL discard the stored admin
session so the impersonated login does not survive it.

#### Scenario: Logout while impersonating

- **WHEN** a user signs out while impersonating
- **THEN** both sessions are cleared
- **AND** the app returns to the sign-in flow

## MODIFIED Requirements

### Requirement: Unauthorized responses end the session

When the API returns `401`, the application SHALL dispatch the
`auth:unauthorized` event and clear the stored session, except while
impersonating: the first unauthorized response SHALL end only the impersonated
session and restore the stored admin session.

#### Scenario: Expired token

- **WHEN** an API request returns `401`
- **THEN** the app clears the token, refresh token, and user data
- **AND** the user returns to the sign-in flow

#### Scenario: Impersonated token expires

- **WHEN** an API request returns `401` while impersonating
- **THEN** the impersonated session is discarded
- **AND** the stored admin session is restored
- **AND** the user is notified that the impersonation ended

#### Scenario: Session fails again after restore

- **WHEN** an API request returns `401` again after the admin session was
  restored
- **THEN** the app clears the stored session and returns to the sign-in flow
