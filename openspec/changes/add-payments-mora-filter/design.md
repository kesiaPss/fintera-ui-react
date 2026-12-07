## Context

`GET /api/v1/payments` already supports `status` (including the virtual
`overdue` value), `start_date`/`end_date`, and `search_term`. Each payment
response carries `overdue_days`, but the server had no way to filter by age, so
filtering the fetched page in the browser would break pagination and counts.

The analytics mora panel (`MoraCard`) groups overdue balance into `days_30`,
`days_60` and `days_90_plus`. The backend aging helper
(`models.AgingBucketIndex`) defines 1–30, 31–60, 61–90 and 90+ days, and the
stats panel folds 61–90 into its 90+ bucket. The payments filter mirrors that
three-bucket view so both screens describe the same portfolio.

## Goals / Non-Goals

**Goals:**

- Filter the paginated payment list by overdue age on the server.
- Keep counts and pagination consistent with the other filters.
- Match the chip group drawn in `05 - Pagos`.

**Non-Goals:**

- Changing what counts as overdue (still pending payments past their due date).
- Rewriting the aging panel or the overdue export.
- Adding saved filters or persistence beyond the URL.

## Decisions

### Server-side `overdue_bucket` parameter

`GET /api/v1/payments` accepts `overdue_bucket=30|60|90`. The repository applies
the bucket with SQL date arithmetic on `payments.due_date`, combined with
`status = pending`, so the count used for pagination is filtered too. Unknown
values are ignored.

`30` covers 1–30 days past due, `60` covers 31–60 and `90` covers 61+ to match
the analytics panel labels; the chip is labelled `90+` because that is how the
panel presents the folded bucket.

Alternative: compute the bucket on the client from `overdue_days`. Rejected
because it only filters the current page and leaves totals wrong.

### Chip group sets the overdue tab

Age only applies to overdue payments, so selecting a bucket also selects the
`Vencidos` tab. Switching to another status tab clears the bucket. This keeps
the visible tab and the filter consistent without showing empty lists.

### URL state

The selected bucket lives in the URL as `?mora=30|60|90`, next to `?status=`.
A shared link or a reload restores the filter. Invalid values fall back to
"all".

## Risks / Trade-offs

- [Bucket boundaries use the database calendar date while the API's
  `overdue_days` uses the deployment business calendar] → The existing virtual
  `overdue` status already uses `CURRENT_DATE`; the filter stays consistent
  with the rest of the list.
- [Selecting a bucket changes the active tab] → Intentional: the tabs and the
  bucket describe the same subset of rows.

## Migration Plan

Deploy the backend parameter first. The UI sends `overdue_bucket` only when a
bucket is selected; an older backend ignores the unknown parameter and returns
the unfiltered list, so the page still works during rollout.

## Open Questions

None.
