## Why

The `05 - Pagos` design includes an overdue-age chip group
(`Todas / 30 días / 60 días / 90+ días`) next to the search and date filters,
but the payments page has no way to narrow the list by how long a payment has
been past due. Collections work needs that cut: a payment 20 days late and one
100 days late require different follow-up.

## What Changes

- Add an `overdue_bucket` query parameter to `GET /api/v1/payments` that filters
  pending, past-due payments by age bucket.
- Add an `Overdue age` chip group to the payments filter row that sets
  `overdue_bucket`, mirrors the selection in the URL, and resets pagination.
- Selecting a bucket selects the `Vencidos` status tab, and switching to another
  tab clears the bucket, because age buckets only describe overdue payments.
- Add English and Spanish labels for the filter.
- Add page tests and component tests for the filter behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `payments`: the payment list gains an overdue-age filter with the same
  1–30 / 31–60 / 61+ buckets used by the analytics mora panel.

## Impact

- `src/features/payments/pages/index.jsx`
- `src/features/payments/components/OverdueAgeFilter.jsx` *(new)*
- `src/features/payments/utils/overdueAge.js` *(new)*
- `src/features/payments/pages/index.test.jsx`
- `src/locales/en.json`, `src/locales/es.json`
- `documentation/design/implementation-map.md`
- Backend counterpart in `FinteraAPI`: `payment_handler.go` and
  `paymentRepository.List` accept `overdue_bucket`.
