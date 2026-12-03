## MODIFIED Requirements

### Requirement: One settings navigation

The system SHALL expose a single settings navigation with General, Finanzas,
Notificaciones, Identidad de marca, Perfil, Seguridad and Términos, replacing the
duplicated admin and personal sidebars.

#### Scenario: Each section has its own screen

- **WHEN** a settings section is opened
- **THEN** it renders in the shared settings shell

#### Scenario: Finance rules have their own screen

- **WHEN** an admin opens Finanzas
- **THEN** `/settings/finance` renders the money and financing rules in one place
  instead of scattering them across General

### Requirement: General settings sections

The admin settings pages SHALL present their configuration as consistent, open
sections rather than nested cards. General SHALL include Application name,
Support, Legal and contact and Regional (language and timezone); Finanzas SHALL
include currency and the financing rules; Notificaciones SHALL include the
notification rules. Each section has a heading, description, validation and its
own save/discard controls.

#### Scenario: Open General settings

- **WHEN** an admin opens `/settings/general`
- **THEN** the page shows application name, support contacts, legal details and
  regional defaults, with no reservation or financing rules mixed in

#### Scenario: Section save is independent

- **WHEN** an admin changes and saves one section
- **THEN** only that section's values are changed, and the other sections keep
  their stored values

#### Scenario: Validation feedback

- **WHEN** an admin submits invalid values in a section
- **THEN** saving is blocked, the error is shown inline in that section, and the
  other sections remain unchanged

#### Scenario: Discard changes

- **WHEN** an admin discards changes in a section
- **THEN** that section's fields return to the last saved values

### Requirement: Support and reservations settings

The General page SHALL let an admin configure the support WhatsApp number and the
support email. The reservation and payment policy fields (hold duration, minimum
reservation, reservation due days and both down payment due windows) SHALL live in
the Finanzas page instead, validated and saved there.

#### Scenario: Load support and reservation values

- **WHEN** an admin opens the General page
- **THEN** the current support WhatsApp number and support email are shown, and no
  reservation policy field appears on that page

#### Scenario: Save support and reservation values

- **WHEN** an admin saves valid support values from General, or valid reservation
  values from Finanzas
- **THEN** each page sends only its own fields and a success message confirms the
  update

#### Scenario: Invalid reservation values

- **WHEN** a percentage is outside 0–100, a minimum is greater than its maximum, a
  term is outside 1–360 months, a due window is outside 1–365 days, or the
  down-payment window is shorter than the reservation window
- **THEN** saving is blocked with inline feedback on the Finanzas page

#### Scenario: Minimum reservation applies

- **WHEN** a reservation is created below `reservation_min_percent` of the prima
- **THEN** the reservation form blocks the request and states the minimum amount
  and percentage

### Requirement: Regional defaults

The General page SHALL let an admin configure the default locale and timezone.
The default currency SHALL be configured in the Finanzas page. These defaults
SHALL be used for new records and for display formatting when a record does not
specify its own value.

#### Scenario: Save regional defaults

- **WHEN** an admin saves a valid locale and timezone
- **THEN** the settings are persisted and used as the deployment defaults

#### Scenario: Currency lives with the money rules

- **WHEN** an admin changes the default currency
- **THEN** the control is on the Finanzas page and the new currency formats
  amounts across the application

#### Scenario: Record-specific values win

- **WHEN** a contract already has its own currency or a user has a saved locale
- **THEN** the record or user value is used instead of the regional default

#### Scenario: Invalid regional values

- **WHEN** the locale is unsupported or the timezone is invalid
- **THEN** saving is blocked with inline feedback

### Requirement: Notification settings

The Notificaciones page SHALL let an admin enable or disable customer email
notifications, enable or disable overdue reminders, and configure how many days
before a payment due date the upcoming reminder is sent.

#### Scenario: Save notification settings

- **WHEN** an admin saves valid notification settings
- **THEN** the settings are persisted and reflected by customer-facing reminder
  behavior

#### Scenario: Reminder lead time

- **WHEN** the upcoming reminder is set to a number of days
- **THEN** upcoming-payment reminders are based on that lead time rather than a
  fixed value

#### Scenario: Deployment kill switch

- **WHEN** the deployment disables email globally
- **THEN** customer emails remain disabled even if the admin setting is enabled

## ADDED Requirements

### Requirement: Finance settings

The Finanzas page SHALL let an admin configure the default currency, the prima
minimum and maximum as percentages of the lot price, the reservation minimum as a
percentage of the prima, the payment-term minimum and maximum in months, the
reservation hold duration, the reservation due days and both down payment due
windows. Saving SHALL send only these fields to `PUT /api/v1/settings`.

#### Scenario: Load finance values

- **WHEN** an admin opens `/settings/finance`
- **THEN** the stored currency, percentage and term values are shown

#### Scenario: Inconsistent ranges are blocked

- **WHEN** a percentage is outside 0–100, a minimum is greater than its maximum,
  a term is outside 1–360 months, or a prima due window is shorter than the
  reservation window
- **THEN** saving is blocked with inline feedback naming the offending field

#### Scenario: Finance limits drive the reservation form

- **WHEN** an admin saves a new prima minimum percentage
- **THEN** the reservation wizard and the payment schedule previews use it without
  a code change
