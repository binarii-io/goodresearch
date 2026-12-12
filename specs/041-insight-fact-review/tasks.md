---
description: "Tasks for spec 041, review the facts of an insight card by card"
---

# Tasks: Review the facts of an insight, card by card

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution V). The domain is written test first, use cases run on fakes, the e2e runs with axe. Heavy suites run on srv-dev or in CI, never on the MacBook.

Paths:
- `S/` = `apps/api/src/modules/synthesis/`
- `W/` = `apps/web/src/features/synthesis/`
- `C/` = `packages/contracts/src/`

## Phase 1: Setup

- [X] T001 Migration `apps/api/drizzle/0065_insight_fact_review.sql` (generated with `pnpm --filter @goodresearch/api db:generate` after T002): on `synthesis_insight_facts` add `review text not null default 'to-review'`, `reviewed_by text`, `reviewed_at timestamptz`; existing rows take `to-review` (FR-002).
- [X] T002 Drizzle schema `S/infrastructure/schema.ts`: the three columns on `synthesisInsightFacts`, with a doc comment "spec 041: a person's review of the link".

## Phase 2: Foundational (blocks every story)

- [X] T003 Domain type in `S/domain/insights.ts`: `Link` gains `review: 'to-review' | 'kept'`, `reviewedBy: string | null`, `reviewedAt: Date | null`; `mergeInsights` writes run links with `review: 'to-review'` and nulls.
- [X] T004 Store mapping in `S/infrastructure/synthesis.drizzle-store.ts` (`linkOf`, `linkRows`): read and write the three columns; fake in `S/tests/fakes/in-memory-synthesis.ts` already stores links whole (check, adapt fixtures that build `Link` literals across `S/tests/**` to include the new fields).
- [X] T005 Tests first in `S/tests/fact-review.test.ts` (new) for `S/domain/fact-review.ts`, one test per transition of [data-model.md](data-model.md):
  - keep on `to-review` → `kept`, reviewedBy/At set, version + 1; keep on `suggested` → `counted` + `kept`; keep on `unlinked` → `counted` + `kept`;
  - dismiss → `unlinked` with reviewedBy/At; dismissing the last counted support of a `validated` or `edited` insight → `INSIGHT_NEEDS_SUPPORT`; a `proposed` insight may lose its last support;
  - reset on `kept` → `to-review`; reset with `restore: 'suggested'` on a kept link that was suggested → `suggested`; reset with `restore` on `unlinked` → that state + `to-review`; `restore` on a link not unlinked and not kept → `VALIDATION`;
  - unknown fact id → `INSIGHT_NOT_FOUND`;
  - `receiveFact`: no link → new `support`, `counted`, `kept`, `origin: person`, snapshot of the fact; existing `counter` link keeps its role and becomes `counted` + `kept`; `unlinked` or `suggested` link → `counted` + `kept`; a rejected fact, a deleted fact or a fact outside the project → `FACT_NOT_ACCEPTED`;
  - `reviewOf(links)` → `{ total, kept, dismissed, toReview }` with the rules of data-model.md, and `done` = `toReview === 0 && kept + dismissed > 0`;
  - texts, status and decision of the insight never change (FR-024).
- [X] T006 Domain `S/domain/fact-review.ts` (pure, no import outside the domain): `keepLink`, `dismissLink` (built on `unlinkFact`), `resetLink`, `receiveFact`, `reviewOf`, until T005 passes.
- [X] T007 Tests first in `S/tests/insights.test.ts` and `S/tests/decisions.test.ts`: `mergeInsights` on a `proposed` insight keeps a link with `review: 'kept'` (its role, state and review) as it keeps a person's link, and gives new AI links `to-review`; a run on a decided insight adds `suggested` links `to-review`; `personLink` (through `linkFact` and `createInsight`) writes `kept` with the person and time; `markReviewed` keeps each link's `review`.
- [X] T008 Make T007 pass in `S/domain/insights.ts` (`mergeInsights` kept rule) and `S/domain/decisions.ts` (`personLink` writes kept).
- [X] T009 Contracts in `C/insights.ts` (exactly [contracts/api.md](contracts/api.md)):
  - `LinkReview = z.enum(['to-review', 'kept'])`;
  - `InsightLink` gains `review: LinkReview` and `verbatims: z.array(z.object({ text: z.string(), participant: z.string().nullable() }))`;
  - `InsightCard` gains `number: z.number().int()` and `review: z.object({ total, kept, dismissed, toReview })` (ints);
  - `InsightsOverview` gains `review: z.object({ links, reviewed, insights, done })` (ints);
  - `InsightsQuery` gains `review: z.enum(['to-review', 'done']).optional()`;
  - `ReviewFact` (meta id `ReviewFact`): `{ version: Version, decision: z.enum(['keep','dismiss','reset']), restore: z.enum(['counted','suggested']).optional() }`;
  - `MoveFact` (meta id `MoveFact`): `{ version: Version, to: Id, keepHere: z.boolean() }`;
  - `MoveFactAck` (meta id `MoveFactAck`): `{ version: Version, target: z.object({ id: Id, version: Version }), here: z.enum(['done','changed','needs-support']) }`.

**Checkpoint**: domain green; the link carries its review end to end.

## Phase 3: User Story 1 — Check the facts card by card (P1) 🎯 MVP

**Goal**: keep, dismiss, skip and undo each linked fact from a card, with keyboard and drag; saved per link.

**Independent test**: spec US1 (10 facts: 6 kept, 3 dismissed, 1 skipped, undo; reload shows the same).

- [X] T010 [US1] Tests first in `S/tests/insight-use-cases.test.ts`: `review` keep/dismiss/reset through the command (version + 1, saved); stale version → `VERSION_CONFLICT`; a reader (`canChange: false`) refused as other insight commands are; `INSIGHT_NEEDS_SUPPORT` on the last support of a validated insight.
- [X] T011 [US1] Command `review(accountId, projectId, insightId, factId, input: ReviewFact)` in `S/application/commands/insight-commands.ts`, through `change(...)` with the decision context, dispatching to `keepLink`/`dismissLink`/`resetLink`; returned with the others.
- [X] T012 [US1] Route `POST ${base}/insights/:insightId/facts/:factId/review` (operationId `reviewInsightFact`, body `ReviewFact`, 200 `VersionAck`) in `S/infrastructure/http.routes.ts`, as the link route is built.
- [X] T013 [US1] Tests first then query in `S/application/queries/insight-queries.ts` `detail`: each link gains `review`, `alsoIn` (ids of the project's other insights holding the fact, not unlinked, from a new store read `insightsHolding(projectId, factIds)` — one SQL select on `synthesis_insight_facts` joined to the project's insights; fake in `S/tests/fakes/in-memory-synthesis.ts`) and `verbatims` read with `deps.sources.verbatims(factIds of this insight)` only when `project.canChange !== false`, for facts of studies the person can open (deck rule, spec 026); a reader gets `[]` (test in `S/tests/insight-use-cases.test.ts`).
- [X] T014 [US1] Run `pnpm generate` (OpenAPI + `packages/api-client`).
- [X] T015 [US1] Labels in `W/labels.ts`: `REVIEW_FILTERS` (`to-review` "To review", `all` "All", `kept` "Kept", `dismissed` "Dismissed") and words of research R9 via Lingui `msg`.
- [X] T016 [US1] Component `W/fact-review.tsx` (new), props `{ projectId, insight: InsightDetail }`, from `packages/ui` only (`Card`, `Badge`, `Button`, `Segmented`, icons):
  - insight statement and description above the card (FR-004);
  - card filters To review / All / Kept / Dismissed with counts, "Card n / N" (FR-010); order support then counter, by participant (FR-011);
  - card: role badge, Suggested badge, participant (or respondents), statement (`useBilingual`), verbatims list (quote + participant), `FactSource` link, the fact's state when not accepted with *Accept the fact / Reject the fact* as in `Links` (US1-8);
  - buttons Dismiss (X), Skip, Keep (✓), Undo; Keep/Dismiss call `reviewInsightFact` with the version shown; then refresh the insight and the overview (`useRefreshInsights`); `VERSION_CONFLICT` → toast + refresh (FR-022); `INSIGHT_NEEDS_SUPPORT` → its error message;
  - Skip: client order only (FR-007); Undo stack per insight visit with `{ factId, before: { state, review } }`, `reset` with `restore` when the link was unlinked or suggested (FR-008);
  - keyboard on `window` while mounted: ArrowRight keep, ArrowLeft dismiss, `z` undo, ignored when `event.target` is an input, textarea, select, contenteditable, or inside `[role=dialog]`/`[role=menu]`, or with a modifier key (FR-009);
  - drag/swipe: Pointer Events with `setPointerCapture`, translate + slight rotate, decide beyond 120 px, else spring back; `motion-reduce:` no transform (research R8);
  - `aria-live="polite"` region announcing "Kept", "Dismissed", "Undone";
  - read-only (`useCanChange()` false): no action buttons, no keys, no drag (FR-023);
  - all done: message with counts and *Next insight to review* (FR-021; callback prop `onNext`);
  - no linked fact: empty state saying so, pointing to Content to link facts (edge case);
  - a card whose fact is deleted, rejected or outside the project: Dismiss only, no Keep, Transfer or Add (edge case).
- [X] T017 [US1] `W/insight-panel.tsx`: a header with `Segmented` *Content / Fact review* (mode and setter given by the tab), Content = today's body unchanged; Fact review renders `FactReview`.
- [X] T018 [US1] `W/insights-tab.tsx`: `mode` state (`content | review`) kept across selected insights (FR-001), passed to `InsightPanel`; `onNext` selects the next insight in list order whose `review.toReview > 0`.

**Checkpoint**: US1 works alone (quickstart 1–5, 8).

## Phase 4: User Story 2 — Move a fact to its insight (P1)

**Goal**: transfer or add a card's fact to another insight, or create one from it.

**Independent test**: spec US2.

- [X] T019 [US2] Tests first in `S/tests/insight-use-cases.test.ts` for `move`: transfer → target holds it kept as support, source `unlinked`; addition → kept in both; target = source or not in the project → `INSIGHT_NOT_FOUND`; source stale → `VERSION_CONFLICT` and nothing written; target saved meanwhile (stale once) → retried and done; source fails after the target was written (decided insight's last support) → `here: 'needs-support'`, target holds the fact; rejected fact → `FACT_NOT_ACCEPTED`; reader refused.
- [X] T020 [US2] Command `move(accountId, projectId, insightId, factId, input: MoveFact)` in `S/application/commands/insight-commands.ts` per research R5: check source (project, version) and target, `receiveFact` on the target saved with up to 3 retries on `stale`, then `keepLink` or `dismissLink` on the source against `input.version`; answer `{ version, target, here }`.
- [X] T021 [US2] Route `POST ${base}/insights/:insightId/facts/:factId/move` (operationId `moveInsightFact`, body `MoveFact`, 200 `MoveFactAck`) in `S/infrastructure/http.routes.ts`; `pnpm generate`.
- [X] T022 [US2] Overview `number` (needed by the picker): in `S/application/queries/insight-queries.ts` `overview`, give each card its 1-based position among all the project's insights in theme order then creation order, before filters; test in `S/tests/insight-use-cases.test.ts`.
- [X] T023 [US2] `W/new-insight-dialog.tsx`: optional props `initialSupport?: string` (preselected as support when the dialog opens) and `onCreated?: (id: string) => void`.
- [X] T024 [US2] Component `W/move-fact-dialog.tsx` (new, `Dialog` from `packages/ui`): props `{ projectId, insightId, version, link, mode: 'transfer' | 'add', onDone }`; the fact's statement at the top; search input (number `#3` or `3`, theme title, words of the statement, folded); list from `useGetInsights(projectId, {})` without the current insight, each row with `#number`, theme, polarity, status (rejected marked), statement, and "Already holds this fact" when its id is in the link's `alsoIn` (row stays choosable, US2-4); *Create an insight* opens `NewInsightDialog` with `initialSupport`, then for a transfer sends `reviewInsightFact` `dismiss` on the source; answers `here !== 'done'` → toast saying the fact was added there but stays here (FR-017).
- [X] T025 [US2] `W/fact-review.tsx`: *Add to an insight* and *Transfer to an insight* buttons under the card open `MoveFactDialog`; after a transfer the next card shows.

**Checkpoint**: US1 + US2 (quickstart 6–7).

## Phase 5: User Story 3 — Progress across the project (P2)

**Goal**: counts per insight, project totals, list filter.

**Independent test**: spec US3.

- [X] T026 [US3] Tests first then query in `S/application/queries/insight-queries.ts`: `cardOf` adds `review: reviewOf(i.links)` (without `done`); `overview` adds `review: { links, reviewed, insights, done }` over insights not rejected, and the filter `review` (`to-review`: `toReview > 0`; `done`: `toReview === 0 && reviewed > 0`; rejected insights only without it) (FR-018, FR-019); route query param through `InsightsQuery` in `S/infrastructure/http.routes.ts`; `pnpm generate`.
- [X] T027 [P] [US3] `W/insight-card.tsx`: `#number` before the statement and a progress line `reviewed / total` with kept and dismissed counts (`Progress` from `packages/ui`), hidden for an insight with no link.
- [X] T028 [US3] `W/insights-tab.tsx`: header total "x / y facts reviewed · a / b insights done"; a `Choice` *Review* (All / To review / Done) with the other filters.
- [X] T029 [US3] `W/insight-panel.tsx` header: `#number`, theme, participants supporting (from the confidence already returned), kept / dismissed summary (FR-020).

## Phase 6: User Story 4 — Switch between content and review (P2)

- [X] T030 [US4] Check in `W/insight-panel.tsx` that switching modes keeps the Content edits as today and the review position (filter and current card) per insight during the visit (state lifted into the tab keyed by insight id); keys typed in Content fields never decide (covered by T016's guard).

## Phase 7: Polish & cross-cutting

- [X] T031 [P] Lingui: `pnpm --filter @goodresearch/web i18n:extract`; fill every new French string in `apps/web/src/locales/fr/messages.po` with the glossary of research R9.
- [X] T032 [P] Docs: `S/README.md` section "Fact review (spec 041)" (link review, review and move commands, run rule); `docs/domain/context-map.md`: Insight link gains `review` (to review / kept), dismiss = unlink, move; glossary rows of research R9.
- [X] T033 [P] E2E `apps/web/e2e/insight-fact-review.spec.ts`: switch to Fact review, keep with ArrowRight, dismiss with ArrowLeft, undo with `z`, transfer to another insight, progress in the list; axe on the pane and the dialog.
- [X] T034 Integration test in the `api:int` project (store round trip of `review`, `reviewed_by`, `reviewed_at`; migration default) next to the existing synthesis store tests.
- [X] T035 `pnpm check` and `pnpm exec vitest run --project api:unit` green; full suites on srv-dev or CI.
- [X] T036 Restart the local stack (`docker compose -p goodresearch up -d --build`) for the requester's test; no push before their validation.

## Dependencies

- T001–T002 → T003–T004 → T005–T009 (Foundational) → US1 (T010–T018) → US2 (T019–T025) → US3 (T026–T029) → US4 (T030) → Polish.
- US2 needs US1's card (T016). US3's back end (T026) is independent of US1's UI and can run after Phase 2. US4 is a check on US1's switch.

## Parallel opportunities

- T005 and T007 (two test files); T009 alongside T005–T008.
- T013 alongside T011–T012; T015 alongside the API tasks.
- T026 (API) alongside T023–T024 (web); T027 alongside T028.
- T031, T032, T033 together.

## Implementation strategy

MVP = Phases 1–3 (review card by card, saved). Then US2 (move), US3 (progress), US4 (switch check), polish. The requester tests on the local stack before any push.
