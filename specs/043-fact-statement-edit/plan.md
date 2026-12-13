# Implementation Plan: Correct a fact's statement during the fact review

**Branch**: `043-fact-statement-edit` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/043-fact-statement-edit/spec.md`

## Summary

On a Fact review card (spec 041), the fact's statement becomes the design system's `InlineEdit` for a person who can change it. Saving sends the existing decision `edit` on a fact of any source, used here for interview and survey facts (`POST /api/facts/:factId/decision`, spec 039) with the statement in the interface language and the version the card holds, then refreshes the insight. No server, contract, data or migration change: a web-only change in `apps/web/src/features/synthesis/fact-review.tsx`, its catalogs, an end-to-end step and the docs.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19

**Primary Dependencies**: `@goodresearch/ui` (`InlineEdit`), `@goodresearch/api-client` (`useDecideAnyFact`, generated), Lingui

**Storage**: N/A (reuses the fact's statement, status and version as stored today)

**Testing**: Playwright + axe end-to-end (`apps/web/e2e/insights.spec.ts`, in CI); the edit decision's rules are already covered by the evidence module's unit and integration tests (spec 039)

**Target Platform**: Web app (desktop and touch browsers)

**Project Type**: Web application (modular monolith API + React web app)

**Performance Goals**: The save and the refresh of one insight, as the review's keep/dismiss today

**Constraints**: WCAG 2.2 AA; keys typed in the field never decide (spec 041 FR-009); one insight's facts loaded, nothing more

**Scale/Scope**: One component, about 50 lines; 1 new UI string

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | Spec 043 in the same PR | ✅ |
| II. DDD | No domain or module change; the web calls the existing command through the generated client | ✅ |
| III. Provider-agnostic | No vendor touched | ✅ |
| IV. AI proposes, humans decide | A person's edit makes the fact `edited`; no AI pass overwrites it (existing rule). The translation of the other language is the existing AI step of an edit, through the AI Gateway and recorded in the usage ledger (research R2) | ✅ |
| V. Test-first on the domain | No domain rule added; the edit's rules have their tests (spec 039). End-to-end step for the new flow | ✅ |
| VI. Type safety | Generated client and contract; no hand-written type | ✅ |
| VII. Privacy | The statement keeps the no-name rule (server-side) | ✅ |
| VIII. Accessible & international | `InlineEdit` from the design system (keyboard, focus return, live announcement); strings in Lingui, EN and FR | ✅ |
| IX. Simplicity | No new endpoint, dependency or pattern | ✅ |

Post-design re-check: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/043-fact-statement-edit/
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
├── src/features/synthesis/fact-review.tsx   # statement in place, save through the edit decision
├── src/locales/{en,fr}/messages.po          # the field's hint
└── e2e/insights.spec.ts                     # correct a statement from a card
apps/api/src/modules/synthesis/README.md         # Fact review section: the in-place correction
docs/domain/context-map.md                       # Fact review entry
```

**Structure Decision**: web app only; the API's evidence module already offers the decision.

## Complexity Tracking

No violation.
