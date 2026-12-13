---
description: "Tasks for spec 045 — sort the interview schedule by person to interview"
---

# Tasks: Sort the interview schedule by person to interview

**Input**: Design documents from `/specs/045-schedule-name-sort/`

**Tests**: no domain rule; one end-to-end step (constitution V).

## Phase 1: Setup

- [X] T001 [P] Re-export `ArrowUpDownIcon` from lucide in `packages/ui/src/components/icons.tsx` (alphabetical place)

## Phase 2: Foundational

- [X] T002 Create `apps/web/src/features/preparation/schedule-order.ts`: `type ScheduleOrder = 'date' | 'name-asc' | 'name-desc'`, `nextOrder(order)` (date → name-asc → name-desc → date) and `sortedSchedule(rows, order, locale)` returning a new array: `rows` unchanged for `date`, else a stable sort by `interviewee` with `Intl.Collator(locale, { sensitivity: 'base', numeric: true })`, reversed for `name-desc` (R2)

## Phase 3: User Story 1 — Find a person in the schedule by name (P1) 🎯 MVP

**Independent Test**: spec US1 Independent Test; quickstart.

- [X] T003 [US1] In `apps/web/e2e/preparation.spec.ts` (US5 schedule block), plan two more people ("anna Example" and "Émile Example", dates around Sam's), press the "Person to interview" header and assert the first column reads anna, Émile, Sam (A to Z), then Sam, Émile, anna (Z to A), then the date order; `expectAccessible` with a name order; remove the added rows at the end as the test does for Sam
- [X] T004 [US1] In `apps/web/src/features/preparation/schedule.tsx`, hold `order` (`'date'` first) in `InterviewSchedule`; compute `shown = sortedSchedule(rows, order, i18n.locale)` and render the body from `shown` (FR-001, FR-002, FR-003, FR-006)
- [X] T005 [US1] In the same file, the "Person to interview" `TableHead` gets `aria-sort` (`none | ascending | descending`) and a ghost `Button` (label, `ArrowUpDownIcon` / `ArrowUpIcon` / `ArrowDownIcon`, accessible name per contracts/ui.md) calling `setOrder(nextOrder(order))`; a polite live region says the order applied (FR-004)
- [X] T006 [US1] In the same file, `exportCsv` lists `shown` instead of `rows` (FR-005)

## Phase 4: Polish

- [X] T007 [P] `pnpm --filter @goodresearch/web i18n:extract`, French strings per contracts/ui.md in `apps/web/src/locales/fr/messages.po` (FR-007)
- [X] T008 [P] `docs/domain/context-map.md`: the interview schedule can be sorted by person to interview (spec 045)
- [X] T009 `biome check` and `tsc` on `apps/web` and `packages/ui`; full checks and e2e in CI

## Dependencies

T001, T002 → T004 → T005 → T006; T003 after T005; T007 after T006; T008 any time; T009 last.

## Implementation Strategy

Single story, single PR.
