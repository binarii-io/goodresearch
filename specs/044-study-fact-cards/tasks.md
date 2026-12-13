---
description: "Tasks for spec 044 — decide the facts of an interview study card by card"
---

# Tasks: Decide the facts of an interview study card by card

**Input**: Design documents from `/specs/044-study-fact-cards/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: no domain rule added; end-to-end tests in `apps/web/e2e/analysis-facts.spec.ts` (constitution V).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

No setup: no dependency, schema or contract change.

## Phase 2: Foundational (blocks US1 and US2)

- [X] T001 Extract the filters bar (Status, Theme, Polarity, Participant, Interview) from `apps/web/src/features/analysis/facts-list.tsx` into `apps/web/src/features/analysis/fact-filters.tsx`: a `FactFilters` value type (`status: 'to-decide' | 'accepted' | 'rejected' | 'all'`, `theme`, `polarity`, `participant`, `session`, each `'all'` when unset), a `factsQuery(filters, page)` helper building the `useListFacts` params, and a `FactFiltersBar` component taking the filters, `onChange`, the themes, participants and interviews of the page, and an `action` slot (R5)
- [X] T002 Make `FactsList` in `apps/web/src/features/analysis/facts-list.tsx` take `filters` and `onFilters` from its parent and render `FactFiltersBar` with "Accept all shown" in the action slot; its behaviour otherwise unchanged (FR-002)

## Phase 3: User Story 1 — Decide the facts one card at a time (P1) 🎯 MVP

**Goal**: Cards mode decides one fact at a time. **Independent Test**: quickstart scenarios 1–3, 7.

- [X] T003 [US1] Write the cards flow in `apps/web/e2e/analysis-facts.spec.ts`: after the facts are found, open the Facts sub-tab, see Cards pressed and "Card 1 / N", accept with ArrowRight, undo with `z`, reject with ArrowLeft, check the status counts, run `expectAccessible`
- [X] T004 [US1] Create `apps/web/src/features/analysis/fact-cards.tsx`: `FactCards({ studyId, filters, onFilters, onOpen })` reading `useListFacts(studyId, factsQuery(filters, page))` (pages of 50, R3); the card (article "Fact n of N") with `FactStatusBadge`, polarity badge (`TONE_FILLS`), theme ("Other" when null), participants, interview (number outside the team), statement via `useStatement` with its translation note, verbatims as buttons calling `onOpen(sessionId, segmentId)` (spans when no `onOpen`), the "Verbatims are hidden" note when `verbatimsHidden` (FR-004)
- [X] T005 [US1] In `fact-cards.tsx`, decisions through `useDecideFact` then the refresh of the study's facts, overview and the fact's interview: accept (heart, ArrowRight, drag right past 120 px), reject (cross, ArrowLeft, drag left), disabled when already in that state; after a decision the next card of the filter (same index in "To decide", next index otherwise, clamped); refusals toasted with `errorMessage` and the page refreshed (FR-005, FR-008, FR-011)
- [X] T006 [US1] In `fact-cards.tsx`, the undo stack `{ factId, before, version }` (30 at most, version = seen + 1) and Undo (button, `z`/`Z`) sending `reopen` / `accept` / `reject` per R2; Previous / Next (buttons, ArrowUp / ArrowDown) round the ends across pages, "Card n / N" over the whole filter (FR-006, FR-007, R3)
- [X] T007 [US1] In `fact-cards.tsx`, keys ignored in fields, dialogs, menus, on held keys and with modifiers; Up/Down only when focus is in the cards or on the page body; decisions announced in an `aria-live` region; the empty state ("No fact left in this filter.", counts, "See all the facts"); readers get cards and navigation only (FR-008, FR-010, FR-012, FR-013: no insight action)

## Phase 4: User Story 2 — Switch between cards and the list (P1)

**Goal**: the Cards / List switch with shared filters. **Independent Test**: quickstart scenarios 4–5.

- [X] T008 [US2] In `apps/web/src/features/analysis/study-facts.tsx` (`useStudyFactsState`, `StudyFacts`, `ReaderFacts` for a reader's route `apps/web/src/routes/_authenticated/studies/$studyId.tsx`) and `apps/web/src/features/analysis/analysis-tab.tsx`, hold `filters` (status "to-decide" for the team, "accepted" for a reader via `useCanChange`) and `mode` (`'cards'` first) in `AnalysisTab`, so they survive opening an interview; in the Facts sub-tab render a `Segmented` "Cards" / "List" and `FactCards` or `FactsList` with the shared filters (FR-001, FR-003)
- [X] T009 [US2] Update the list steps of `apps/web/e2e/analysis-facts.spec.ts` (Facts sub-tab) to choose "List" first, and check the interview filter stays when switching back to Cards

## Phase 5: User Story 3 — Correct a fact's statement from its card (P2)

**Goal**: statement in place. **Independent Test**: quickstart scenario 6.

- [X] T010 [US3] In `fact-cards.tsx`, the statement as `InlineEdit` (multiline, `maxLength` 200, label "Statement", hint as spec 043, `key` the fact id, `data-no-drag` wrapper) when the person can change the study and the statement exists in their language; save with `useDecideFact` `edit` and `{ [language]: text.trim() }` at the fact's version, nothing sent when unchanged after trimming; the error kept to its fact; refresh after (FR-009)

## Phase 6: Polish

- [X] T011 [P] Run `pnpm --filter @goodresearch/web i18n:extract` and translate the new strings in `apps/web/src/locales/fr/messages.po` with the glossary (Cards → Cartes, List → Liste) (FR-015)
- [X] T012 [P] Add the cards mode to `docs/domain/context-map.md` (Fact entry or Analysis, and the bilingual glossary row "Cards / List (study facts) | Cartes / Liste | Spec 044")
- [X] T013 Run `pnpm exec biome check` and `tsc` on `apps/web`; full checks, tests and e2e in CI; restart the local stack for the requester's test (quickstart)

## Dependencies & Execution Order

- T001 → T002 → T008; T004 → T005 → T006 → T007 → T010 (same file); T003 and T009 after T008; T011 after T010; T012 any time; T013 last.

## Parallel Example

```text
T011 (catalogs) and T012 (context map) together once the code is done.
```

## Implementation Strategy

US1 + US2 together are the MVP (cards need the switch to reach the list); US3 next; the requester tests locally before any push (no CI before validation).
