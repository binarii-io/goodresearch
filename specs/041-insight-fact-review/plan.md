# Implementation Plan: Review the facts of an insight, card by card

**Branch**: `041-insight-fact-review` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/041-insight-fact-review/spec.md`

## Summary

An insight's links to facts (spec 013) already hold a role, a state (`counted | suggested | unlinked`) and a snapshot. The review adds one thing to the link: **`review`** (`to-review | kept`, who, when). Dismissing is today's Unlink. Everything else is built on that:

- **Domain** (`synthesis/domain/fact-review.ts`, pure): `keepLink`, `dismissLink` (wraps `unlinkFact`), `resetLink` (Undo), `receiveFact` (the target side of a transfer or an addition), `reviewOf(links)` (progress). `personLink` writes kept links; `mergeInsights` keeps a kept link as it keeps a person's (research R3).
- **Commands**: `review` (one link, one insight, version-checked) and `move` (target first, then source: two aggregates, two saves, never losing the fact; research R5).
- **Queries**: the overview adds each insight's number and review counts, the project totals and a `review` filter, from the links it already loads; the detail adds each link's review and its verbatims (the deck's rule: none for readers).
- **Web**: the insight pane gets a *Content / Fact review* switch (`Segmented`); a new `FactReview` shows one card at a time with keep/dismiss/skip/undo, keyboard and pointer drag, card filters, a *Transfer / Add to an insight* dialog (search over the overview's insights, *Create an insight* through `NewInsightDialog`); the insight list shows progress and gets *All / To review / Done*.
- No AI call, no cost (FR-025).

## Technical Context

**Language/Version**: TypeScript strict, Node (repo versions)

**Primary Dependencies**: Fastify, Zod, Drizzle, React, TanStack Query, Lingui, `packages/ui`, all already used; no new dependency (drag with Pointer Events, research R8). Orval regenerates the client.

**Storage**: PostgreSQL; migration 0065 adds `review`, `reviewed_by`, `reviewed_at` to `synthesis_insight_facts`.

**Testing**: Vitest.
- Domain first (`fact-review.test.ts`, `insights.test.ts`): each transition of data-model.md; suggested → counted on keep; dismiss guard on a decided insight; reset with and without restore; `receiveFact` on a new, an existing, a suggested and an unlinked link; a rejected fact refused; `reviewOf` counts; a run keeps kept links and links runs add are to review; `personLink` writes kept.
- Use cases on fakes (`insight-use-cases.test.ts`): review with a stale version; move (transfer, addition), target = source refused, source changed meanwhile → `here: changed` and the target holds the fact; a reader refused; overview counts, number and `review` filter; detail verbatims hidden for a reader.
- Integration (`api:int`): store round trip of the new columns, migration default on existing rows.
- UI (`ui` project, axe): none new in `packages/ui` (existing components only).
- Playwright `apps/web/e2e/insight-fact-review.spec.ts`: switch, keyboard keep/dismiss/undo, transfer, progress, axe.

Heavy suites run on srv-dev or in CI, never on the MacBook.

**Target Platform**: The self-hosted web app.

**Performance Goals**: The Insights tab costs the same reads as today (SC-006): counts come from links already loaded; the detail adds one verbatims read for one insight's facts.

**Constraints**: spec 026 reader rules (no quotes, masked names, no actions); version check on every decision; keyboard shortcuts never fire in text fields or dialogs.

**Scale/Scope**: Up to ~25 insights a run, tens of insights a project, ~50 facts an insight, ~500–1000 links a project.

## Constitution Check

| Principle | Gate | Status |
|---|---|---|
| I Spec-driven | Spec 041; Spec Kit steps run | Pass |
| II DDD | Review rules in the pure synthesis domain; commands change one Insight each; the move use case writes two aggregates in two saves, ordered (R5); queries stay reads | Pass |
| III Provider-agnostic | No provider involved | Pass |
| IV AI proposes, humans decide | A run never changes a person's review and never links a dismissed fact again (R3); reviewing never decides the insight | Pass |
| V Test-first | Domain tests of each transition and of the run rule come first in tasks | Pass |
| VI Contracts | `ReviewFact`, `MoveFact`, `MoveFactAck`, changed `InsightCard`, `InsightLink`, `InsightsOverview`, `InsightsQuery` in Zod; OpenAPI and client regenerated | Pass |
| VII Privacy | Verbatims only for members who can change the project and studies they can open (deck rule, spec 026); statements masked for readers as today | Pass |
| VIII Accessible, international | Every gesture has a button; shortcuts skip text fields; live region for outcomes; reduced motion; Lingui EN/FR with the glossary of research R9; axe in e2e | Pass |
| IX Simplicity | Three columns, no new table, no gesture library; `NewInsightDialog` reused for "Create an insight" | Pass |

Re-checked after design: pass.

## Project Structure

### Documentation (this feature)

```text
specs/041-insight-fact-review/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
packages/contracts/src/insights.ts                       # ReviewFact, MoveFact, MoveFactAck; InsightCard.number/review; InsightLink.review/verbatims; overview totals; review filter
packages/api-client/                                     # regenerated
apps/api/drizzle/0065_insight_fact_review.sql            # new columns
apps/api/src/modules/synthesis/
├── domain/insights.ts                                   # Link.review/reviewedBy/reviewedAt; mergeInsights keeps kept links
├── domain/decisions.ts                                  # personLink writes kept
├── domain/fact-review.ts                                # new: keepLink, dismissLink, resetLink, receiveFact, reviewOf
├── application/commands/insight-commands.ts             # review, move
├── application/queries/insight-queries.ts               # number, review counts, totals, filter; link review + verbatims
├── infrastructure/schema.ts, synthesis.drizzle-store.ts # columns, mapping
├── infrastructure/http.routes.ts                        # two routes; review query param
├── tests/fact-review.test.ts                            # new, domain
├── tests/insights.test.ts, insight-use-cases.test.ts    # run rule, use cases
├── tests/fakes/in-memory-synthesis.ts                   # verbatims of facts if missing
└── README.md                                            # "Fact review (spec 041)"
apps/web/src/features/synthesis/
├── insights-tab.tsx                                     # mode state, review filter, totals
├── insight-card.tsx                                     # number, progress
├── insight-panel.tsx                                    # header switch; Content = today's body
├── fact-review.tsx                                      # new: cards, filters, keyboard, drag, undo
├── move-fact-dialog.tsx                                 # new: target search, transfer/add, create
├── new-insight-dialog.tsx                               # initialSupport, onCreated
└── labels.ts                                            # review labels
apps/web/src/locales/{en,fr}/messages.po                 # extracted, FR filled
apps/web/e2e/insight-fact-review.spec.ts                 # new
docs/domain/context-map.md                               # Link review, glossary rows
```

**Structure Decision**: Everything belongs to the Synthesis module and the synthesis feature of the web app; no new module.

## Complexity Tracking

No violation.
