---

description: "Task list for spec 047: keeping a fact in an insight accepts the fact"
---

# Tasks: Keeping a fact in an insight accepts the fact

**Input**: Design documents from `/specs/047-insight-keep-accepts-fact/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/port.md, quickstart.md

**Tests**: Required by the constitution (domain test-first, fakes over mocks).

## Phase 1: Setup

None: no new package, no new endpoint.

## Phase 2: Foundational

- [X] T001 Add the port `acceptKeptFacts(accountId: string, factIds: readonly string[]): Promise<void>` to `SynthesisSources` (doc comment from contracts/port.md: accepts as this person the facts still to decide, leaves the others and the studies the person cannot decide, never rejects) in apps/api/src/modules/synthesis/application/ports.ts, and record calls in the fake sources in apps/api/src/modules/synthesis/tests/fakes/

## Phase 3: User Story 1 - Keeping a fact accepts it (P1) 🎯 MVP

**Goal**: every link a person makes kept accepts its fact when it is to decide.

**Independent Test**: keep a fact to decide on its review card; the study's Facts show it accepted, decided by that person.

- [X] T002 [US1] Write failing tests for `newlyKept(before: Insight | null, after: Insight): string[]` in apps/api/src/modules/synthesis/tests/fact-review.test.ts: a link becoming kept (to-review → kept, suggested → counted kept, unlinked → kept, new person link) is returned; a link already kept, a role change, a reset, a dismiss and a decision return nothing; `before = null` returns every counted kept link
- [X] T003 [US1] Implement `newlyKept` in apps/api/src/modules/synthesis/domain/fact-review.ts (counted, review `kept`, absent or not `kept` before)
- [X] T004 [US1] Write failing use-case tests in apps/api/src/modules/synthesis/tests/insight-use-cases.test.ts: Keep calls `acceptKeptFacts` with the fact; transfer and add call it for the target (and for the source when kept here); link by hand, accepting a suggestion and creating an insight with facts call it; a role change, dismiss, undo, validate call nothing; a refused keep (stale version, rejected insight) calls nothing; a port failure leaves the command's result `ok`
- [X] T005 [US1] In apps/api/src/modules/synthesis/application/commands/insight-commands.ts add `acceptKept(accountId, before, after)` (calls the port with `newlyKept` when non-empty, catches and logs any error) and call it after each successful `saveInsight` of a person's command: `change`, `create`, `move` (target and source); not the bulk validation, which keeps no link
- [X] T006 [US1] Implement `acceptKeptFacts` in apps/api/src/compose.ts: read the facts with `evidenceReads.factsByIds`, keep `status === 'proposed'`, call `evidence.handlers.decisions.acceptMany({ id: accountId, role }, items)` (the person's real workspace role), log what was left at info level with fact ids and counts only (no statement, no name)
- [X] T007 [US1] In apps/web/src/features/synthesis/fact-review.tsx, insight-panel.tsx and move-fact-dialog.tsx, after a keep, transfer, add or link succeeds, also invalidate the study facts and project facts panel queries (as their own decisions do) so they show the fact accepted without reload
- [X] T008 [US1] Add to the Fact review help text that keeping a fact to decide also accepts it in its study, in apps/web/src/features/synthesis/fact-review.tsx; run `pnpm --filter @goodresearch/web i18n:extract` and translate in apps/web/src/locales/fr/messages.po (glossary: Garder, Accepté)
- [X] T009 [US1] Add a component scenario in apps/api/tests/facts.component.test.ts (the composed app on PostgreSQL; the insights e2e accepts every fact before its run, so it holds no fact to decide): a person links a fact still to decide to an insight, then the study's fact board shows it accepted; an accepted fact keeps its version

## Phase 4: User Story 2 - Facts already kept are accepted (P1)

**Goal**: the backfill.

**Independent Test**: apply the migration on a database with kept, to-review and rejected links: only proposed kept facts become accepted.

- [X] T010 [US2] Write a failing integration test in apps/api/tests/kept-facts-backfill.int.test.ts: proposed fact kept in two insights → accepted, `decided_by`/`decided_at` of the earliest keep, version + 1; proposed fact only to review or dismissed, accepted, edited and rejected facts kept → unchanged; an observation fact kept → its observation accepted too; a task fact kept → `figures_changed = false`; second run → no change
- [X] T011 [US2] Write the data migration apps/api/drizzle/0067_kept_facts_accepted.sql (custom, no schema change; per research R4: `usability_observations` and `evidence_usability_supports` first from the target set, then `evidence_facts` status `accepted`, `decided_by`, `decided_at`, `version + 1`) and register it in apps/api/drizzle/meta/_journal.json; generated with `drizzle-kit generate --custom`

## Phase 5: Polish

- [X] T012 [P] Document the rule in apps/api/src/modules/synthesis/README.md (fact review: a keep accepts a fact to decide, through `acceptKeptFacts`) and in docs/domain/context-map.md (Insight, Fact review: kept accepts a fact to decide; never a rejected one; undo keeps the acceptance; glossary row Keep)
- [ ] T013 Run `pnpm check` and `pnpm test` on srv-dev (`~/work/bench.sh`), then walk through quickstart.md on the local stack

## Dependencies

- T001 before T004–T006. T002 → T003 → T004 → T005. T006 after T001. T007–T009 after T005–T006.
- US2 (T010–T011) is independent of US1 and can run in parallel with it.
- T012–T013 last.

## Parallel examples

- T003 (domain) and T010 (migration test) touch different files.
- T008 (strings) and T011 (migration) in parallel.

## Implementation strategy

MVP = US1 (new keeps accept their fact). US2 then backfills existing data; both ship in one PR.
