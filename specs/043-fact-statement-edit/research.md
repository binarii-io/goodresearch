# Research: Correct a fact's statement during the fact review

## R1 — Which server call saves the correction

- **Decision**: the existing decision on a fact of any source, `POST /api/facts/:factId/decision` with `{ decision: 'edit', version, statement: { [language]: text } }` (`decideAnyFact`, spec 039).
- **Rationale**: a review card can hold an interview, survey or usability fact; this one path applies each source's rules, checks the version and the no-name rule, and makes a fact still to decide `edited`. The card already carries the fact's `version`. Usability facts are left out of the in-place correction (R4).
- **Alternatives considered**: the study-scoped `decideFact` the card uses to accept or reject — interview facts only, so survey and usability cards could not be corrected; a new insight-scoped endpoint — duplicates the rules for no gain.

## R2 — Language and translation, and its cost

- **Decision**: write the interface language only; the other is translated behind by the existing step of an edited fact.
- **Rationale**: same as the fact dialog and the survey fact edit; the translation already goes through the AI Gateway and is recorded in the usage ledger against the fact's source (`facts-translation:<session>` for interviews), where that source's costs show. This feature adds no AI step, so no new cost display (requester validated the behaviour on 2026-12-13).
- **Alternatives considered**: both languages in two fields — heavier on a card meant for speed; showing a translation cost on the card — a fraction of a cent per edit, shown nowhere else for edits.

## R3 — The field

- **Decision**: `InlineEdit` from `packages/ui`, multiline, `maxLength` 200, its value rendered with the card's statement typography; wrapped in `data-no-drag`; keyed by fact so a new card starts closed; its error cleared when the card changes.
- **Rationale**: already the product's in-place editor (project name, assistant), keyboard operable with focus return and a live announcement; the review's key handler already ignores keys typed in a textarea (spec 041 FR-009), and the card's drag ignores `[data-no-drag]`.
- **Alternatives considered**: a dialog as in the study — leaves the card's flow; a single-line field — truncates long statements.

## R4 — When the field shows

- **Decision**: when the person can change the project, the insight is not rejected, the fact has a statement in the person's language and a version, is not deleted, not rejected in its study, not outside the person's studies, not a usability fact, and another insight is not loading.
- **Review (PR #63)**: an observation's fact is refused unless written in its protocol's language (`compose.ts`), which the card does not know, so usability facts stay plain text; a statement shown from the other language (not translated yet) would be saved as the person's language, so it stays plain text too.
- **Rationale**: mirrors who may decide the card (spec 041) and what the server would refuse anyway; the field stays mounted while saving so a refused save keeps the person's text.
