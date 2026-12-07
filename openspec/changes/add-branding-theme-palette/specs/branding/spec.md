## ADDED Requirements

### Requirement: Brand theme palette

The brand identity page SHALL provide a theme palette section that derives a three-role palette from the organization logo, allows manual adjustment, keeps explicit light and dark values, and saves them with the branding settings.

The palette has three roles: **primary** (buttons and actions), **secondary** (hover and chips), and **accent** (links and states). Each role has a light value and a dark value.

#### Scenario: Detect colors from the logo

- **WHEN** an admin opens `/settings/branding` and a logo is configured or selected
- **THEN** the palette section shows swatches for colors detected from that logo file
- **AND** every detected color (up to the detector limit) is shown, with its hex value and a color name or role hint
- **AND** each swatch offers a copy action that copies its hex value and confirms it
- **AND** a re-analyze action recomputes the swatches from the current logo

#### Scenario: Suggest role palette

- **WHEN** the logo colors have been detected
- **THEN** the page proposes primary, secondary, and accent values for light and dark modes
- **AND** the suggestion column and the preview reflect those detected colors dynamically
- **AND** the suggestion marks whether it matches the bundled landing defaults
- **AND** applying the suggestion stages the proposed values for all three roles

#### Scenario: Manual override

- **WHEN** an admin edits the hex value of any role
- **THEN** the new value is accepted only if it is a valid six-digit hex color
- **AND** invalid values show an inline validation error and are ignored
- **AND** the edit overrides the proposal for that role and mode without changing the saved palette until applied
- **AND** a light/dark switch edits the matching trio independently
- **AND** overrides reset when the logo changes

#### Scenario: Preview before saving

- **WHEN** the palette has a proposal (detected values plus overrides)
- **THEN** the preview renders a primary button, a secondary chip, and an accent link with those values
- **AND** switching light/dark updates the preview using the corresponding trio
- **AND** applying the proposal makes the existing save bar report the pending palette changes

#### Scenario: Save the palette

- **WHEN** an admin saves palette changes
- **THEN** the six theme values are persisted through the branding write endpoint
- **AND** the returned branding is applied to the local branding cache immediately
- **AND** a success toast is shown

#### Scenario: Unset or invalid palette falls back

- **WHEN** the branding payload has no theme values or invalid values
- **THEN** the palette section and preview fall back to the bundled landing defaults
- **AND** the application keeps working with the previous cached branding

#### Scenario: Non-admin access

- **WHEN** a non-admin opens `/settings/branding`
- **THEN** the settings area is not available, consistent with the existing admin-only settings behavior
