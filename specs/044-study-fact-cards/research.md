# Research: Decide the facts of an interview study card by card

## R1 — Which calls decide a card

- **Decision**: the study's own decision on an interview fact, `useDecideFact` (`PATCH /api/studies/:studyId/facts/:factId`: `accept | reject | reopen | edit`, at the version seen), then the refresh the list uses (`useRefreshFacts`: the study's facts list, the facts overview, the interview's facts).
- **Rationale**: exactly the list's Accept and Reject (FR-005); interview studies only, so no need for the any-source path.
- **Alternatives considered**: `decideAnyFact` (spec 039) — works too, but the list uses the study's route and the same rules apply.

## R2 — Undo

- **Decision**: a stack of the visit's decisions `{ factId, before, version }` (at most 30). `before` is the status seen; `version` the fact's version after the decision (a decision always adds one, `domain/facts.ts`). Undo sends `reopen` when `before` was to decide, `accept` when accepted or edited, `reject` when rejected, at that version.
- **Rationale**: the decided fact may have left the filter, so its version is not in the page; the server's rule makes it known. A stale version is refused (FR-011) and the person told.
- **Alternatives considered**: reading the fact again before undoing — an extra request for each undo.
- **Note**: undoing a decision on an **edited** fact makes it accepted (its statement is kept); "edited" only says a person wrote the statement.

- **Review (PR #64)**: a refused undo leaves the stack (older ones stay undoable); each decision or undo on a fact moves the version of its older entries.

## R3 — Pages and position

- **Decision**: Cards reads the same page query as the list (50 facts) with the shared filters; it keeps `page` and an index in the page. Next past the page's end loads the next page (round to page 1); Previous before its start loads the previous page and lands on its last card. "Card n / N" is `(page − 1) × pageSize + index + 1` over `total`. After a decision in "To decide", the index stays (the next fact takes the place), clamped to the page; in another filter the index moves on.
- **Rationale**: loads only what is shown (one page), no new endpoint.

## R4 — Gestures and look

- **Decision**: the drag threshold (120 px), the keys (Right, Left, Z, Up, Down; ignored in fields, dialogs, menus and on held keys) and the round heart and cross buttons follow spec 041's review, written again in `fact-cards.tsx`.
- **Rationale**: the two reviews take different decisions on different objects; a shared abstraction now would bend both. If a third use comes, extract a hook.

## R5 — Shared filters and mode

- **Decision**: the Analysis tab holds the filters (status, theme, polarity, participant, interview) and the mode, passed to the filters bar, `FactsList` and `FactCards`. The status starts on "To decide" for a person who can change the study, "Accepted" for a reader; the mode starts on Cards. Both survive opening an interview (the tab stays mounted around it).
- **Rationale**: FR-001, FR-003, US2 scenario 3. Today the list's own filters were lost on opening an interview; they now stay too.
- **Alternatives considered**: URL search params — more than asked.

## R6 — Statement in place

- **Decision**: `InlineEdit` (multiline, 200) on the card's statement, saved with `useDecideFact` `edit` and `statement: { [language]: text }`, as spec 043 does on the insight card.
