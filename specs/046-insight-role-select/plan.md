# Implementation Plan: Change a linked fact's role in place on the insight page

**Branch**: `046-insight-role-select` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/046-insight-role-select/spec.md`

## Summary

In the insight pane's linked facts (`Links` in `insight-panel.tsx`), the role badge becomes a compact design-system `Select` ("Supports" / "Goes against") when the person can change and the link's role can change (not suggested; fact accepted, changed or to decide). Choosing the other role calls the existing `onRole` (link command `POST …/insights/:insightId/facts/:factId`, `{ version, role }`); the separate "Move to …" button is removed. The select is controlled by the saved role, so a refused change shows the saved role again. The link command changes only the role of a counted link (its review and snapshot stay; origin becomes the person's), so a role change on the Fact review card leaves the card in place, to review; the card order is taken once per insight so a fact keeps its number.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19

**Primary Dependencies**: `@goodresearch/ui` (`Select`, `Badge`), Lingui, generated api-client (`useLinkFact`, unchanged)

**Storage**: N/A (the link's `role` already exists)

**Testing**: Playwright + axe (`apps/web/e2e/insights.spec.ts`, in CI)

**Target Platform**: Web app

**Project Type**: Web application

**Performance Goals**: One request per change, as today

**Constraints**: WCAG 2.2 AA (a named combobox, keyboard operable)

**Scale/Scope**: One component, 1 new UI string (the select's accessible name), 2 strings removed

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | Spec 046 in the same PR | ✅ |
| II. DDD | One domain rule (`linkFact` on a counted link), tested first; same command and API | ✅ |
| III–IV, VII | No vendor, AI or personal data change | ✅ |
| V. Tests | Domain test written first; e2e covers the change and the refusal | ✅ |
| VI. Type safety | Select value narrowed to `'support' \| 'counter'` | ✅ |
| VIII. Accessible & international | Design system select, accessible name, EN and FR | ✅ |
| IX. Simplicity | Reuse `onRole`; remove the button it replaces | ✅ |

Post-design re-check: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/046-insight-role-select/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/web/src/features/synthesis/insight-panel.tsx   # role select in Links, "Move to …" removed
apps/web/src/features/synthesis/fact-review.tsx     # role select on the card: role only, card stays; order fixed per insight
apps/api/src/modules/synthesis/domain/decisions.ts  # linkFact: a counted link changes only its role (review, snapshot kept)
apps/api/src/modules/synthesis/tests/decisions.test.ts
apps/web/src/locales/{en,fr}/messages.po
apps/web/e2e/insights.spec.ts
apps/api/src/modules/synthesis/README.md            # how a role is changed from the pane
docs/domain/context-map.md                          # glossary row: role changed from the role itself
```

**Structure Decision**: web app only, Synthesis feature folder.

## Complexity Tracking

No violation.
