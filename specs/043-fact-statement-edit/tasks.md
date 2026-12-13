---
description: "Tasks for spec 043 — correct a fact's statement during the fact review"
---

# Tasks: Correct a fact's statement during the fact review

**Input**: Design documents from `/specs/043-fact-statement-edit/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: no domain rule is added (the edit decision's rules are covered by spec 039's tests); one end-to-end step covers the new flow (constitution V: a few end-to-end tests per critical flow).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

No setup: no dependency, schema or contract change (plan.md).

## Phase 2: Foundational

No foundational task: `useDecideAnyFact` and `InlineEdit` exist.

## Phase 3: User Story 1 — Fix the wording of a fact without leaving the review (Priority: P1) 🎯 MVP

**Goal**: the card's statement is corrected in place and saved as an edit of the fact.

**Independent Test**: quickstart.md scenarios 1–6.

### Tests for User Story 1

- [X] T001 [US1] In `apps/web/e2e/insights.spec.ts` (spec 041 block, on the first insight's fact card), click the button "Statement: …", replace the text, press Ctrl+Enter (`ControlOrMeta+Enter`), then assert the card shows the new statement, "Card 1 / 1" still shows and no review decision was taken (the next ArrowRight still keeps the card); run `expectAccessible` with the field open

### Implementation for User Story 1

- [X] T002 [US1] In `apps/web/src/features/synthesis/fact-review.tsx`, add `useDecideAnyFact` and an `editStatement(link, text)` that sends `{ decision: 'edit', version: link.version, statement: { [language]: text.trim() } }` with `language` the interface language (`fr` when the locale starts with `fr`, else `en`), then `onChanged()`; on failure set the error shown under the field and rethrow so the field stays open (FR-002, FR-004)
- [X] T003 [US1] In the same file, render the statement as `InlineEdit` (`multiline`, `maxLength={200}`, label "Statement", saved message "Statement saved", hint per contracts/ui.md, value rendered `font-semibold text-lg leading-snug`, `key` the fact id) inside a `data-no-drag` wrapper, only when `canChange && card.statement && card.version !== null && !gone && !switching`; plain text otherwise (FR-001, FR-003, FR-005, R3, R4)
- [X] T004 [US1] In the same file, clear the field's error when the current card changes, and count the edit's pending save in `busy` so no keep/dismiss runs during a save (edge cases)
- [X] T005 [P] [US1] Run `pnpm --filter @goodresearch/web i18n:extract` and translate the hint in `apps/web/src/locales/fr/messages.po` as in contracts/ui.md (FR-008)

**Checkpoint**: User Story 1 works and is testable on its own (quickstart.md).

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T006 [P] Document the in-place correction in `apps/api/src/modules/synthesis/README.md` ("Fact review of an insight" section: the card's statement is corrected through Evidence's edit decision, the link's review untouched, Evidence changed as for any change)
- [X] T007 [P] Add the in-place correction to the Fact review entry of `docs/domain/context-map.md` (spec 043)
- [X] T008 Run `pnpm exec biome check` and `tsc` on `apps/web`; full `pnpm check`, `pnpm test` and `pnpm e2e` run in CI (no heavy run on the workstation)

## Dependencies & Execution Order

- T002 → T003 → T004 (same file); T005 after T003 (strings exist); T001 after T003.
- T006, T007 in parallel with anything; T008 last.

## Parallel Example

```text
T005 (catalogs), T006 (synthesis README), T007 (context map) together once T003 is done.
```

## Implementation Strategy

Single story: deliver US1 (T001–T005), then polish (T006–T008); validate with quickstart.md.
