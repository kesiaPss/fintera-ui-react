# add-sidebar-credit Delta Specs

## ADDED Requirements

### Requirement: Sidebar developer credit

The authenticated sidebar SHALL show a localized credit that names the product developer and links to the developer's website. The credit SHALL appear at the bottom of the sidebar, below the signed-in user's name and role, and SHALL open the link in a new tab without granting the opened page access to the application window.

#### Scenario: Spanish sidebar credit

- **WHEN** the sidebar is rendered with Spanish as the active locale
- **THEN** the footer shows "Creado por" and the "omegatech.dev" link below the user's role
- **AND** the link points to `https://omegatech.dev/`

#### Scenario: English sidebar credit

- **WHEN** the sidebar is rendered with English as the active locale
- **THEN** the footer shows "Created by" and the "omegatech.dev" link below the user's role

#### Scenario: External link safety

- **WHEN** the user activates the developer link
- **THEN** the site opens in a new tab
- **AND** the new page does not receive a window opener reference
