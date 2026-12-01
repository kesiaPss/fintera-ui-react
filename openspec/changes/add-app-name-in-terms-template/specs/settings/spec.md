# add-app-name-in-terms-template Delta Specs

## ADDED Requirements

### Requirement: Terms template uses the configured application name

The Terms and Conditions template SHALL render the application name configured
in the admin brand identity instead of a hardcoded brand name. The localized
default terms and the HTML produced by **Use default template** SHALL contain
the `{appName}` marker. The Terms page and the login terms modal SHALL replace
that marker with `branding.app_name` at render time, including in custom terms
content that uses the marker. When branding falls back to the bundled defaults,
the bundled name SHALL be used.

#### Scenario: Default terms use the configured name

- **WHEN** the configured application name is "Acme" and no custom terms are saved
- **THEN** the Terms page and the login terms modal show "Bienvenido a Acme" (or the English equivalent)
- **AND** the remaining default sections use "Acme" instead of the bundled name

#### Scenario: Rename updates the template

- **WHEN** an admin changes the application name from "Acme" to "Otra Empresa"
- **THEN** the default terms and any saved terms that contain `{appName}` show "Otra Empresa"
- **AND** the administrator does not need to save the terms again

#### Scenario: Custom content keeps its text

- **WHEN** saved terms do not contain the `{appName}` marker
- **THEN** they render unchanged

#### Scenario: Branding unavailable

- **WHEN** branding is unavailable and the app falls back to the bundled defaults
- **THEN** the terms use the bundled application name

#### Scenario: Apply the default template

- **WHEN** an admin activates **Use default template**
- **THEN** the editor receives HTML that contains the `{appName}` marker
- **AND** the legal editor hint explains that the marker is replaced with the configured application name

#### Scenario: Name contains HTML characters

- **WHEN** the configured application name contains characters such as `&` or `<`
- **THEN** the terms render the characters as text and do not inject markup
