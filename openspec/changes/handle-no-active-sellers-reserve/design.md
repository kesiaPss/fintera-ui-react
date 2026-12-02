# Design — Handle the "No Active Sellers" Rejection in the Reserve Wizard

## API error surface

`src/lib/apiClient.js` builds rejected responses as
`{ message, status, errors }` (lines 115-120). The backend error body carries
`{ "error": "...", "code": "..." }` (see `SELLER_INACTIVE`), but `code` is
dropped. Add `code: data.code ?? null` to the rejected object. Additive and
backward compatible: existing callers keep matching on `status`/`message`.

## Reserve wizard

### `src/features/projects/pages/reserve/index.jsx`

The submit `catch` (line 172) uses `err.message ||
t("reservations.errorCreatingContract")`. Add a branch before the fallback:

```js
if (err?.code === "NO_ACTIVE_SELLERS") {
  setError(t("reservations.errorNoSellers"));
} else {
  setError(err.message || t("reservations.errorCreatingContract"));
}
```

### `SellerQuestion.jsx` / `ReserveWizard.jsx`

`SellerQuestion` renders `sellerAssignments.noSellers` when the list is empty
but keeps the automatic option selectable (lines 155-167). When `sellers`
is empty and the list is not in an error state, disable the automatic option
and show the note as a warning; the wizard's Confirm step builds
`assignmentOrigin: "automatic"` when no seller is selected
(`ReserveWizard.jsx:410`), which the API now rejects. The seller list lives in
`ReserveWizard` state (`sellers`, `sellersError`), so the empty check passes
`disabled` through the existing props.

Keep the failure path unchanged: when `sellersError` is set, the automatic
option stays enabled and the submit-time message covers the rejection.

## i18n

- `reservations.errorNoSellers` in `src/locales/es.json` and `en.json`:
  "No hay vendedores activos para asignar la reserva. Intenta más tarde." /
  English equivalent.
- `sellerAssignments.noSellers` copy updated to state that the reservation
  cannot be created without an active seller.

## Testing

- `apiClient` test: rejected JSON with `code` exposes it on the error.
- Reserve page test: `NO_ACTIVE_SELLERS` shows the dedicated message.
- `SellerQuestion.test.jsx`: empty list disables automatic; error keeps it.

## Rollback

Revert the four files; the API change is independent and the wizard falls
back to showing the raw backend message.
