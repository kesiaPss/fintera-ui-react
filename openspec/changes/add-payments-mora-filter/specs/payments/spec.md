## ADDED Requirements

### Requirement: Overdue age filter

The payments page SHALL provide an overdue age filter with the buckets
`Todas`, `30 días`, `60 días` and `90+ días`, matching the buckets of the
analytics mora panel: 1–30, 31–60 and 61+ days past due. The selected bucket
SHALL be sent to the API as `overdue_bucket` and SHALL be reflected in the URL
as `?mora=`.

#### Scenario: Filter by age bucket

- **WHEN** the user selects the `30 días` chip
- **THEN** the list requests payments with `overdue_bucket=30`
- **AND** only pending payments 1–30 days past due are shown
- **AND** pagination restarts at the first page
- **AND** the URL contains `mora=30`

#### Scenario: Selecting a bucket selects the overdue tab

- **WHEN** the user selects an age bucket
- **THEN** the `Vencidos` status tab becomes active
- **AND** the request includes `status=overdue`

#### Scenario: Switching tabs clears the bucket

- **WHEN** an age bucket is active and the user selects a different status tab
- **THEN** the request no longer includes `overdue_bucket`
- **AND** the `Todas` chip becomes active

#### Scenario: Restore the filter from the URL

- **WHEN** the page opens with `?status=overdue&mora=90`
- **THEN** the `90+ días` chip is active
- **AND** the list requests payments with `overdue_bucket=90`
