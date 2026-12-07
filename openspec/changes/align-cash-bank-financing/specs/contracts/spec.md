## ADDED Requirements

### Requirement: Bank contracts show their prima
The contract detail and the payment schedule summary SHALL treat bank as a
prima-bearing modality: the prima total, the prima balance and the financed
amount (`total − prima`) are shown the same way as for direct contracts. Cash
contracts keep the reserve-only breakdown.

#### Scenario: Bank contract detail
- **WHEN** an admin opens a bank contract with a 90,000 prima and a 45,000
  reserve
- **THEN** the terms card shows the prima total, a 45,000 prima balance and
  210,000 financed

#### Scenario: Schedule summary for bank
- **WHEN** the payment schedule modal opens for that bank contract
- **THEN** the summary reports prima 90,000, prima balance 45,000 and
  financed 210,000

### Requirement: Missing schedules can be regenerated
The contract detail SHALL offer a repair action for approved contracts that
have no generated schedule. Running it SHALL refresh the detail with the
regenerated payments and SHALL not duplicate existing ones.

#### Scenario: Repairing a stuck bank contract
- **WHEN** an admin runs the repair action on an approved bank contract whose
  only payment is the reservation
- **THEN** the missing payments appear in the schedule and the reservation
  payment is kept once
