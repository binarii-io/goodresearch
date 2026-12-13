# Implementation Plan: Decide the facts of an interview study card by card

**Branch**: `044-study-fact-cards` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/044-study-fact-cards/spec.md`

## Summary

The Facts sub-tab of an interview study's Analysis gets a **Cards / List** switch. The filters and the mode move up into the Analysis tab so both modes share them and they survive opening an interview. List is today's `FactsList`, fed the shared filters. Cards is a new `FactCards` component: one fact of the filter's page at a time, decided with the study's existing decisions (`useDecideFact`: accept, reject, reopen, edit), with keys, drag and undo as in the insight fact review (spec 041), and the statement corrected in place (spec 043). Web only: no server, contract, data or migration change.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19

**Primary Dependencies**: `@goodresearch/ui` (`Segmented`, `Button`, `Badge`, `InlineEdit`, icons), `@goodresearch/api-client` (`useListFacts`, `useDecideFact`, generated), TanStack Query, Lingui

**Storage**: N/A

**Testing**: Playwright + axe end-to-end (`apps/web/e2e/`, in CI); the decision rules are covered by the evidence module's tests (specs 012, 039)

**Target Platform**: Web app (desktop and touch browsers)

**Project Type**: Web application (modular monolith API + React web app)

**Performance Goals**: A decision and the refresh of one page of facts (50), as the list today

**Constraints**: WCAG 2.2 AA; keys typed in a field, dialog or menu never decide; one page of the filter loaded at a time (load only what is shown)

**Scale/Scope**: One new component (~400 lines), a filters bar extracted, the Analysis tab holding filters and mode; ~25 UI strings

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | Spec 044 in the same PR | ✅ |
| II. DDD | No domain or module change; the web calls existing commands and queries through the generated client | ✅ |
| III. Provider-agnostic | No vendor touched | ✅ |
| IV. AI proposes, humans decide | A person accepts, rejects, reopens or edits AI facts; no AI pass overwrites it (existing rules). No new AI step | ✅ |
| V. Test-first on the domain | No domain rule added; end-to-end test of the cards flow | ✅ |
| VI. Type safety | Generated client and contract | ✅ |
| VII. Privacy | Verbatims hidden as in the list (reader, study not anonymised); interview by number outside the team | ✅ |
| VIII. Accessible & international | Design system pieces; buttons for every key; live announcement; EN and FR | ✅ |
| IX. Simplicity | No new endpoint or dependency; the card gestures are copied from spec 041's review rather than abstracted (two uses, different decisions; research R4) | ✅ |

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/044-study-fact-cards/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/web/
├── src/features/analysis/analysis-tab.tsx    # holds the filters and the mode; Cards / List switch
├── src/features/analysis/fact-filters.tsx    # new: the filters bar, extracted from facts-list.tsx
├── src/features/analysis/facts-list.tsx      # List: takes the shared filters, otherwise unchanged
├── src/features/analysis/fact-cards.tsx      # new: Cards
├── src/locales/{en,fr}/messages.po
└── e2e/analysis-facts.spec.ts                  # cards flow; list steps switch to List first
docs/domain/context-map.md                     # Facts: Cards / List (glossary)
```

**Structure Decision**: web app only, in the Analysis feature folder.

## Complexity Tracking

No violation.
