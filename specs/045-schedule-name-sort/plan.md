# Implementation Plan: Sort the interview schedule by person to interview

**Branch**: `045-schedule-name-sort` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/045-schedule-name-sort/spec.md`

## Summary

The schedule's "Person to interview" header becomes a sort button (date order → A to Z → Z to A). The rows the page already holds are sorted in the browser with `Intl.Collator` (interface language, `sensitivity: 'base'`, `numeric: true`), a stable sort over the server's date order; the CSV download uses the same rows. Web only.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19

**Primary Dependencies**: `@goodresearch/ui` (`TableHead`, `Button`, icons), Lingui

**Storage**: N/A

**Testing**: Playwright + axe (`apps/web/e2e/preparation.spec.ts`, in CI)

**Target Platform**: Web app

**Project Type**: Web application

**Performance Goals**: Instant on a schedule of a few hundred rows (all already loaded)

**Constraints**: WCAG 2.2 AA (`aria-sort` on the header cell, a real button, announced order)

**Scale/Scope**: One component, a small sorting helper, 4 UI strings, one icon re-exported

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | Spec 045 in the same PR | ✅ |
| II. DDD | No domain, query or module change | ✅ |
| III–IV, VII | No vendor, AI or personal data flow change (names already on screen, never sent anywhere) | ✅ |
| V. Tests | No domain rule; e2e covers the order cycle | ✅ |
| VI. Type safety | No new boundary | ✅ |
| VIII. Accessible & international | Design system button and icons, `aria-sort`, EN and FR, collation in the interface language | ✅ |
| IX. Simplicity | Sort in the browser over rows already loaded (the whole schedule is one page); no server parameter | ✅ |

Post-design re-check: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/045-schedule-name-sort/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/web/src/features/preparation/schedule.tsx       # header button, sorted rows, CSV in the order shown
apps/web/src/features/preparation/schedule-order.ts  # new: ScheduleOrder, nextOrder, sortedSchedule
packages/ui/src/components/icons.tsx                 # ArrowUpDownIcon re-exported
apps/web/src/locales/{en,fr}/messages.po
apps/web/e2e/preparation.spec.ts
docs/domain/context-map.md                           # Interview schedule: sortable by person
```

**Structure Decision**: web app only, Preparation feature folder.

## Complexity Tracking

No violation.
