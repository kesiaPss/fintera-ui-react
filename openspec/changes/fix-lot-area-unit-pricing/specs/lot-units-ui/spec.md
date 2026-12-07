# fix-lot-area-unit-pricing Delta Specs

## ADDED Requirements

### Requirement: Lot dimensions are entered and labeled in meters

The lot create and edit forms SHALL label the length and width inputs in
meters ("m") regardless of the project's measurement unit, because the values
entered are meters and are stored as meters without conversion.

#### Scenario: Dimensions label in a non-meter project

- **WHEN** an admin opens the lot create or edit form for a project whose
  measurement unit is `ft2` or `vara2`
- **THEN** the length and width inputs are labeled in meters ("m")
- **AND** the values submitted are stored unchanged as meters

#### Scenario: Dimension labels on display surfaces

- **WHEN** a lot's dimensions are shown on the lot card, the lot details
  modal, or the reservation header
- **THEN** the linear unit label is meters ("m")

### Requirement: Lot areas are expressed in the project's unit

The UI SHALL treat lot areas (`area`, `override_area`) as values already
expressed in the project's measurement unit and SHALL display them verbatim
labeled with `areaUnitLabel`, without client-side conversion.

#### Scenario: Form-computed area

- **WHEN** a lot form computes the area from length × width (meters)
- **THEN** the displayed and submitted area is the product converted from m²
  to the project's unit (e.g. 20 × 10 m → 286.2 varas² / 2152.78 ft²)
- **AND** the area is labeled with the project's unit

#### Scenario: Manual area override

- **WHEN** the admin enables the manual area override and enters a value
- **THEN** the entered value is treated and submitted as being in the
  project's unit
- **AND** the displayed area uses the override value instead of the computed
  one

#### Scenario: API area display

- **WHEN** a lot's `area` or `override_area` is rendered from the API
  (lot card, lot details modal, lots list, reservation header)
- **THEN** the value is shown as received, labeled with the project's unit
- **AND** no multiplication by a unit factor is applied

### Requirement: Manual-area detection respects the project unit

The lot edit form SHALL open in manual-area mode only when a manual override
was actually recorded, and a unit-native computed `area` SHALL NOT activate
the manual mode by itself.

#### Scenario: Unit-native computed area

- **WHEN** the edit form loads a lot with a computed unit-native `area` and
  no positive `override_area`
- **THEN** the form opens in computed mode
- **AND** the manual-area override is not checked and not prefilled

#### Scenario: Recorded manual override

- **WHEN** the edit form loads a lot with a positive `override_area`
- **THEN** the form opens in manual mode with the stored override value

### Requirement: Price derives from unit-native area and PPU

The UI SHALL derive the lot price from the area in the project's unit times
the project's `price_per_square_unit`, and SHALL treat
`price_per_square_unit` as being expressed per the project's unit.

#### Scenario: Calculated price preview

- **WHEN** a lot form computes the estimated price
- **THEN** the price equals the unit-native area times
  `price_per_square_unit` (e.g. varas² project, PPU 100, lot 20 × 10 m →
  286.2 varas² → 28,620)

#### Scenario: Manual price override

- **WHEN** the admin enables the manual price override
- **THEN** the entered value replaces the calculated price in the preview and
  the submission

#### Scenario: Price override detection on edit

- **WHEN** the edit form loads a lot whose `effective_price` differs from
  `price`
- **THEN** the form opens in manual-price mode with `effective_price` as the
  value

### Requirement: Unit change converts prices, not measurements

The application SHALL warn before changing a project's measurement unit that
the change converts the price per unit and recalculates lot prices, while lot
measurements remain unchanged.

#### Scenario: Confirm unit change

- **WHEN** an admin selects a different measurement unit on the project edit
  form
- **THEN** a confirmation dialog explains that the price per unit is
  converted and lot prices are recalculated
- **AND** the dialog does not claim that measurements will be converted

### Requirement: Shared area conversion helpers

The application SHALL provide the area conversion factors and helpers
(`convertArea`, `convertAreaFromM2`) in a single shared module used by all lot
and area consumers, with no duplicated factor constants in feature pages.

#### Scenario: Consistent conversion across consumers

- **WHEN** any page or component converts an area between m² and a project
  unit
- **THEN** it uses the shared conversion helpers
- **AND** the same factors (`10.7639` for ft², `1.431` for varas²) apply
  everywhere
