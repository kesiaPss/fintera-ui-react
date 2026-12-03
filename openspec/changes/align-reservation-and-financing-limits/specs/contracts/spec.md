## ADDED Requirements

### Requirement: Reservation is an advance on the down payment

The contract's `down_payment` SHALL be the total down payment, with the
reservation credited against it. Every surface SHALL derive the figures from
`price`, `prima` and `reserva` as:

```
saldo de prima      = prima − reserva
monto financiado    = precio − prima
cuota mensual       = monto financiado / plazo
```

The reservation SHALL NOT reduce the financed amount a second time, and the
payment schedule SHALL show a prima row of `prima − reserva`.

#### Scenario: Manual reservation matches the portal

- **WHEN** a seller creates a reservation with the same price, prima and
  reservation a customer would submit from the portal
- **THEN** the financed amount, the prima balance and the monthly installment in
  FinteraUI equal the figures the portal showed

#### Scenario: Reservation covers the whole prima

- **WHEN** the reservation equals the prima
- **THEN** the prima balance is zero, no prima row is presented as pending and
  the financed amount is `price − prima`

#### Scenario: Bank and cash keep their shape

- **WHEN** the financing type is bank or cash
- **THEN** the prima is not part of the plan and the balance due is shown against
  the maximum payment date as before

### Requirement: Reservation validation mirrors the configured limits

The reservation wizard SHALL validate the reservation as at least
`reservation_min_percent` of the prima and never more than the prima, and SHALL
show the server's rejection codes (`RESERVE_BELOW_MINIMUM_PERCENT`,
`RESERVE_ABOVE_DOWN_PAYMENT`, `DOWN_PAYMENT_BELOW_MINIMUM`,
`DOWN_PAYMENT_ABOVE_MAXIMUM`, `PAYMENT_TERM_OUT_OF_RANGE`) as the same
explanations the form gives before submitting.

#### Scenario: Editing a pending contract stays inside the limits

- **WHEN** an editor lowers a reservation below the configured share of the prima
- **THEN** the update is rejected and the message states the required minimum
