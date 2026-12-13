---
description: "Tasks for spec 046 — change a linked fact's role in place on the insight page"
---

# Tasks: Change a linked fact's role in place on the insight page

**Input**: Design documents from `/specs/046-insight-role-select/`

**Tests**: no domain rule; one end-to-end step (constitution V).

## Phase 1: Setup

None (no new dependency, icon or API).

## Phase 2: Foundational

None.

## Phase 3: User Story 1 — Change a fact's role from the role itself (P1) 🎯 MVP

**Independent Test**: spec US1 Independent Test; quickstart.

- [X] T001 [US1] In `apps/web/e2e/insights.spec.ts` (US2 block, after "Content"), open the combobox "Role of this fact in the insight", choose "Goes against" and assert it shows "Goes against", then back to "Supports"; after "Validate", choose "Goes against" on the only support and assert the refusal toast and the combobox still "Supports"; `expectAccessible` with the combobox shown
- [X] T002 [US1] In `apps/web/src/features/synthesis/insight-panel.tsx` (`Links`), compute `roleCanChange = canChange && l.state !== 'suggested' && (l.fact === 'accepted' || l.fact === 'changed' || l.fact === 'to-decide')`; when true render a design-system `Select` (`size="sm"`, value `l.role`, items "Supports" / "Goes against", `aria-label` "Role of this fact in the insight", disabled when `busy`) calling `onRole(l, role)` only when the role differs; otherwise keep the `Badge` (FR-001, FR-002, FR-004, FR-005)
- [X] T003 [US1] In the same file, remove the "Move to against" / "Move to support" button (FR-003)

## Phase 4: User Story 2 — Change the role on the Fact review card (P1)

- [X] T007 [US2] Test first in `apps/api/src/modules/synthesis/tests/decisions.test.ts`: `linkFact` on a counted link changes only its role (review, reviewedBy, snapshot kept; origin `person`); then `apps/api/src/modules/synthesis/domain/decisions.ts` (FR-008)
- [X] T008 [US2] In `apps/web/src/features/synthesis/fact-review.tsx`, the card's role is the same `Select` (in a `data-no-drag` wrapper) for a counted link; `changeRole(role)` sends `useLinkFact` `{ version: i.version, role }` when the role differs, refreshes and announces "Now supports" / "Now goes against"; the card stays; the order of the cards is ranked once per insight; `busy` includes the link; `typing()` ignores `[role=combobox]`; a pointer down outside the card's DOM (the list's popup) starts no drag (FR-007)
- [X] T009 [US2] In `apps/web/e2e/insights.spec.ts`, the pane's role changes and back before "Validate", is refused after; the card's role list refuses "Goes against" on the validated insight's only support and the card stays

## Phase 5: Polish

- [X] T004 [P] `pnpm --filter @goodresearch/web i18n:extract`, French « Rôle de ce fait dans l’insight » in `apps/web/src/locales/fr/messages.po` (FR-006)
- [X] T005 [P] `apps/api/src/modules/synthesis/README.md` and `docs/domain/context-map.md`: a fact's role in an insight is changed from the role itself in the insight pane (spec 046)
- [X] T006 `biome check`, `tsc` on `apps/web` and `apps/api`, `api:unit`; full checks and e2e in CI

## Dependencies

T002 → T003 → T004; T001 after T002; T005 any time; T006 last.

## Implementation Strategy

Single story, single PR.
