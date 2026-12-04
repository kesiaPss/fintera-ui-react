# Design: contract-number-search

## Context

The contracts page renders the contract number as `#<id>`, and users type or
paste it with the `#`. The page routes a full UUID to an exact `guid` filter
and everything else to the backend `search_term`. The backend search (separate
repo change) will match `contracts.id::text` after `contract-search-number`
lands.

## Goals / Non-Goals

- Goal: `#125` behaves the same as `125`, and `#<guid>` still resolves to the
  exact guid filter.
- Non-Goal: changing the backend search semantics (tracked in the backend
  repo as `contract-search-number`).
- Non-Goal: stripping `#` in other features; each page normalizes for its own
  identifier rendering.

## Decisions

1. **Normalize at the filter boundary, not the input.** Strip one leading `#`
   when building `filters` (`searchTerm.trim().replace(/^#/, "")`). The input
   keeps the user's literal text, so the debounced draft and the visible value
   are untouched.
2. **Strip before the uuid check.** A pasted guid prefixed with `#` then
   matches the uuid regex and uses the exact `guid` filter instead of falling
   back to `search_term`.
3. **Substring id matching stays on the backend** (`contracts.id::text
   ILIKE ?`), consistent with the payments search fix; `125` may also match
   `#1250`, mirroring how partial guids behave.

## Risks / Trade-offs

- A term like `1` now also matches many contract ids; substring semantics are
  the same as every other searched field, so no new behavior class.
- The `#` strip is intentionally limited to one leading character; a literal
  `#` elsewhere in the term is preserved.
