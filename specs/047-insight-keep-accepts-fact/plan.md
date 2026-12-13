# Implementation Plan: Keeping a fact in an insight accepts the fact

**Branch**: `047-insight-keep-accepts-fact` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/047-insight-keep-accepts-fact/spec.md`

## Summary

After Synthesis saves an insight on a person's command, it compares the links before and after: every fact whose link became **kept** (counted, review `kept`, not kept before) is handed to a new source port, `SynthesisSources.acceptKeptFacts(accountId, factIds)`. `compose.ts` implements it with Evidence: for each fact still `proposed`, in a study the person can open, it calls Evidence's single decision path (`decisions.acceptMany`, spec 039) at each fact's current version (ADR-0014), so every source keeps its rules (an observation's fact is accepted with its observation, a task fact clears "figures changed"). Failures are logged, never returned: the keep stays. The web refreshes the study and project fact queries after a keep. A SQL migration backfills the facts already kept.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node 24, React 19

**Primary Dependencies**: Fastify, Drizzle (PostgreSQL), TanStack Query, generated api-client (no new endpoint)

**Storage**: PostgreSQL; one data migration (`0067`), no schema change

**Testing**: Vitest `api:unit` (domain diff, command with fakes), `api:int` (migration on a real database), component test on the composed app (link by a person → fact board shows accepted)

**Target Platform**: Web app + API

**Project Type**: Web application (monorepo)

**Performance Goals**: A keep adds at most one fact read and one decision per newly kept fact (one, except transfers to a new insight: one)

**Constraints**: Modules talk through `compose.ts` and `index.ts` only (research R1 of spec 013); no AI call; the keep's response is not delayed by a failed acceptance

**Scale/Scope**: 1 port, 1 helper, 4 save paths, 1 migration, 1 UI help text (EN/FR), web cache invalidation

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | Spec 047 in the same PR | ✅ |
| II. DDD | `newlyKept(before, after)` is a pure domain function, tested first; Synthesis reaches Evidence only through its port wired in `compose.ts`; Evidence's decision command unchanged | ✅ |
| III. AI proposes, humans validate | The acceptance is a person's decision (their keep), recorded as theirs; no AI decides | ✅ |
| IV. Proposal lifecycle | A rejected fact is never overridden; reopen stays possible | ✅ |
| V. Tests | Domain test first; command test with fakes; migration integration test; component test through the API | ✅ |
| VI. Type safety | Port typed; no `any` | ✅ |
| VII. Privacy | No new data leaves the app; no AI | ✅ |
| VIII. Accessible & international | Help text in EN and FR through Lingui | ✅ |
| IX. Simplicity | One helper on the save paths instead of one call per command; reuse the decision path | ✅ |

Post-design re-check: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/047-insight-keep-accepts-fact/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/port.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/src/modules/synthesis/domain/fact-review.ts            # newlyKept(before, after)
apps/api/src/modules/synthesis/tests/fact-review.test.ts
apps/api/src/modules/synthesis/application/ports.ts              # SynthesisSources.acceptKeptFacts
apps/api/src/modules/synthesis/application/commands/insight-commands.ts  # call after each saved person command
apps/api/src/modules/synthesis/tests/*                           # fake sources + command tests
apps/api/src/compose.ts                                           # acceptKeptFacts → evidence decisions.acceptMany
apps/api/drizzle/0067_kept_facts_accepted.sql (+ meta journal)    # backfill
apps/api/src/platform/*.int.test.ts or synthesis int test         # backfill test
apps/web/src/features/synthesis/fact-review.tsx, insight-panel.tsx # invalidate fact queries after a keep; help text
apps/web/src/locales/{en,fr}/messages.po
apps/api/tests/facts.component.test.ts                         # keep → accepted through the API
apps/api/src/modules/synthesis/README.md, docs/domain/context-map.md
```

**Structure Decision**: API (Synthesis + composition) and web, no new endpoint.

## Complexity Tracking

No violation.
