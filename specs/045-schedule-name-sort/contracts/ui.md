# UI contract: schedule header

No API change.

| Order | Header button (accessible name) | `aria-sort` | Icon | Announced |
|---|---|---|---|---|
| date (default) | "Person to interview, sort: by date" | none | up-down | — |
| name-asc | "Person to interview, sort: A to Z" | ascending | up | "Sorted A to Z" |
| name-desc | "Person to interview, sort: Z to A" | descending | down | "Sorted Z to A" |

Press (click, Enter, Space): date → name-asc → name-desc → date. CSV: rows in the order shown.

FR: "Personne à interviewer, tri : par date / de A à Z / de Z à A"; "Trié de A à Z", "Trié de Z à A" "Trié par date" (announced in a live region outside the table once the person changes the order).
