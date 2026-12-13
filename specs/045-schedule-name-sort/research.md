# Research: Sort the interview schedule by person to interview

## R1 — Where to sort

- **Decision**: in the browser, over the schedule the page already loaded (`useListPlannedInterviews` returns the whole schedule, in date order).
- **Rationale**: no page or filter on the server; reading stays one query (load only what is shown is respected: nothing more is read).
- **Alternatives considered**: a `sort` parameter on the query — a contract change for no gain.

## R2 — Alphabetical order

- **Decision**: `new Intl.Collator(locale, { sensitivity: 'base', numeric: true })`, `Array.prototype.sort` (stable) over the server's date order, reversed comparator for Z to A (ties keep the date order both ways).
- **Rationale**: accents and case ignored, the language's own rules (FR-003), "P2" before "P10".

## R3 — The control

- **Decision**: a ghost `Button` filling the header cell, its label "Person to interview" with an icon (up-down when unsorted, up for A to Z, down for Z to A), `aria-sort` on the `th` (`none | ascending | descending`), an accessible name "Person to interview, sort: <order>" and a polite live region with the order applied.
- **Rationale**: the pattern of sortable tables (WAI-ARIA APG); keyboard by default.
