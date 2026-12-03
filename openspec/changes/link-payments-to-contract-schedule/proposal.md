# link-payments-to-contract-schedule

Payments must show which contract they belong to and open that contract's payment schedule in one click.

## Why

The `/payments` list shows contract-derived data (client, project, lot) but no
direct reference to the contract, and rows are not clickable on desktop. Staff
reviewing a payment have to search for the contract in another page to see the
installment context. The contract detail page already exposes a payment
schedule tab deep-linkable with `?tab=cronograma`, so the payments list should
link to it.

## What Changes

- Add a **Contract** column to the payments table with the contract guid
  (truncated) as a link to the contract detail page.
- Clicking a payment row (desktop) or card (mobile) navigates to
  `/contracts/:guid?tab=cronograma`, opening the contract on the schedule tab.
- On mobile, the card keeps access to the payment detail through a new
  **Review** action; the contract reference on the card links to the contract.
- The contract reference inside the payment detail modal becomes a link to the
  contract schedule tab.
- Payments without a contract keep showing `—` and are not interactive.

## Capabilities

### Modified Capabilities

- `payments`: the list exposes the contract reference and selecting a payment
  opens the contract's payment schedule tab.

## Impact

- `src/features/payments/pages/index.jsx`, `src/features/payments/components/PaymentItem.jsx`,
  new `src/features/payments/utils/contractLinks.js`, `src/locales/en.json`,
  `src/locales/es.json`, tests in `src/features/payments/`.
- No backend change: the list already returns `contract.guid` / `contract_guid`
  and the contract detail route already supports `?tab=cronograma`.
