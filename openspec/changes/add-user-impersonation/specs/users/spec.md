# Users delta spec

## ADDED Requirements

### Requirement: Admin can log in as a seller

Admins SHALL be able to start an impersonation session for an active seller from
the users page, via a "Log in as" action in the row actions menu and in the user
detail drawer. The action SHALL only be offered when the signed-in user is an
admin and the target is an active seller.

#### Scenario: Action shown for eligible targets

- **WHEN** an admin opens the actions menu or detail drawer of an active seller
- **THEN** a "Log in as" option is available

#### Scenario: Action hidden for ineligible targets

- **WHEN** an admin opens the actions menu or detail drawer of a client,
  another admin, an inactive user, or a historical placeholder account
- **THEN** no "Log in as" option is shown

#### Scenario: Action hidden for non-admins

- **WHEN** a seller or client views the users page actions
- **THEN** no "Log in as" option is shown

### Requirement: Impersonation requires confirmation

Starting an impersonation SHALL require the admin to confirm an explicit dialog
that communicates actions will run as the target user; the session SHALL only be
swapped after confirmation succeeds.

#### Scenario: Confirmed impersonation

- **WHEN** the admin confirms the dialog and the server authorizes the request
- **THEN** the app swaps to the impersonated session
- **AND** lands on the destination the impersonated user would reach after a
  normal sign-in
- **AND** shows a success notification

#### Scenario: Cancelled impersonation

- **WHEN** the admin dismisses the dialog
- **THEN** the current session is unchanged and no request is sent

#### Scenario: Server rejects the impersonation

- **WHEN** the confirmation is accepted but the server denies the request
  (unauthorized caller, ineligible target, unknown user, or unavailable
  endpoint)
- **THEN** the current session is unchanged
- **AND** an error notification explains the failure
