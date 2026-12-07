## MODIFIED Requirements

### Requirement: Controls are keyboard accessible

The system SHALL provide a visible focus ring, minimum 44px targets, and native
keyboard behavior for tabs, dialogs, menus, selects and pagination. A dialog
SHALL move focus into its content when it opens, SHALL keep focus inside until
it closes, and SHALL NOT move focus while its content re-renders as the user
types.

#### Scenario: Dialog closes with Escape

- **WHEN** a dialog is open and the user presses Escape
- **THEN** the dialog closes and focus returns to the trigger

#### Scenario: Focus does not leave an open dialog

- **WHEN** the user tabs through an open dialog
- **THEN** focus stays inside the dialog until it is closed

#### Scenario: Focus stays on the field being edited

- **WHEN** a dialog is open and the user types in a field
- **AND** the dialog re-renders because its content or its callbacks changed
- **THEN** focus remains in the same field
- **AND** the entered value stays in that field

#### Scenario: Focus enters the dialog when it opens

- **WHEN** a dialog opens
- **THEN** focus moves into the dialog content
- **AND** it does not move again while the dialog stays open unless the user moves it
