## MODIFIED Requirements

### Requirement: Direct WhatsApp messages

WhatsApp actions SHALL compose the message at click time and open WhatsApp
(`wa.me`) with the prefilled text; there SHALL be no in-app message preview or
confirmation step. The payment reminder message SHALL include the client name,
project and lot, installment label and amount, the late fee when the
installment is overdue, and the project's bank accounts; it SHALL use the
client's phone when opening the chat. The referral share message SHALL include
the seller name, the deployment's configured application name (falling back to
"Fintera" when no custom application name is configured) and the referral
link, and SHALL let the seller pick the recipient in WhatsApp.

#### Scenario: Seller sends a payment reminder

- **WHEN** the seller taps WhatsApp on a day-list row
- **THEN** WhatsApp opens on the client's chat with the reminder text already
  composed (installment, amount, late fee when overdue and bank accounts)
- **AND** no preview modal is shown in the app

#### Scenario: Seller shares the referral link

- **WHEN** the seller taps WhatsApp on the link row
- **THEN** WhatsApp opens with the share text already composed, including the
  seller name, the configured application name and the referral link

#### Scenario: Rebranded deployment shares its link

- **WHEN** the deployment configures a custom application name and the seller
  shares the referral link via WhatsApp
- **THEN** the composed share text names that custom application instead of
  the default "Fintera"
