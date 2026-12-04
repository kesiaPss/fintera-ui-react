## ADDED Requirements

### Requirement: Reservation wizard shares full account details

The reservation wizard's transfer-details section SHALL show the project's
payment accounts with the full account number so the seller can verify and
share them with the client, while admin lists and previews keep masking
numbers.

#### Scenario: Full number in the share context

- **WHEN** the seller opens the documents step of the reservation wizard for a
  project with payment accounts
- **THEN** each account row shows the full account number next to the bank and
  the account type
