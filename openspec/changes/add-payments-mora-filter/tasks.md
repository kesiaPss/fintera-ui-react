## 1. Backend

- [x] 1.1 Accept `overdue_bucket` (`30`, `60`, `90`) in `GET /api/v1/payments`
- [x] 1.2 Apply the bucket to pending past-due payments in `paymentRepository.List`
- [x] 1.3 Add repository tests for the three bucket predicates

## 2. UI

- [x] 2.1 Add `OverdueAgeFilter` chip group matching the `05 - Pagos` design
- [x] 2.2 Read and write `mora` in the URL and send `overdue_bucket` to the API
- [x] 2.3 Select the `Vencidos` tab when a bucket is chosen and clear the bucket on tab change
- [x] 2.4 Add English and Spanish labels

## 3. Tests and docs

- [x] 3.1 Add a component test for the chip group
- [x] 3.2 Add page tests for request params, page reset, tab sync and URL state
- [x] 3.3 Update the `08 Pagos` entry in `documentation/design/implementation-map.md`
- [x] 3.4 Run `npm run verify`
