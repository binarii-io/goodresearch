# Research: Keeping a fact in an insight accepts the fact

## R1 — Where the acceptance is triggered

- **Decision**: In Synthesis's application layer, after a successful `saveInsight` of a person's command, from the difference between the insight before and after (`newlyKept`): links `counted` with review `kept` that were absent or not kept before.
- **Rationale**: Every path that keeps a link (Keep, transfer and add target, keep-here source, link by hand, accepting a suggestion, an insight written by a person) ends in a save; one diff covers them all, including future ones, and role changes or decisions (which keep the review as it was) trigger nothing.
- **Alternatives**: one call per command (easy to forget on a new path); a domain event bus (none exists in the repo; too much for one consumer).

## R2 — How Synthesis accepts a fact of Evidence

- **Decision**: New port `SynthesisSources.acceptKeptFacts(accountId, factIds)`, wired in `compose.ts` to Evidence: read the facts (`factsByIds`), keep those `proposed`, call `decisions.acceptMany(actor, items)` (spec 039 single path, interview facts batched by study). The decision path checks the person's access to the study (readers and people without folder access are refused, FR-003).
- **Rationale**: Modules talk only through `compose.ts`; the decision path applies each source's rules (observation facts are decided with their observation; task facts clear "figures changed").
- **Alternatives**: writing the fact status from Synthesis (breaks module boundaries and source rules).

## R3 — Failure handling and order

- **Decision**: The insight is saved first; then the facts are accepted; any failure (version conflict, refused access, fact deleted) is logged and swallowed; the command result is unchanged.
- **Rationale**: FR-005 (nothing accepted when the keep is refused) and the edge case "the keep stays when the acceptance fails". The fact can still be accepted in its study.
- **Alternatives**: a transaction across modules (no shared unit of work across modules).

## R4 — Backfill

- **Decision**: SQL data migration `0067`: target = `evidence_facts` with `status = 'proposed'` having a `synthesis_insight_facts` link with `review = 'kept'` and `state = 'counted'`; earliest keep (`DISTINCT ON (fact_id) … ORDER BY reviewed_at`) gives `decided_by`/`decided_at`; `version + 1`. Also, for the same facts: `usability_observations` of observation facts → `accepted`, same decider, `version + 1`; `evidence_usability_supports.figures_changed = false` for task facts (as `decideTaskFact`). Idempotent: a second run finds no `proposed` target.
- **Rationale**: Same result as the decision path, plus the interview rules of the decision path (a verbatim not set aside, every such verbatim's participant known), in one statement, without an actor session (the keeper may have left the team since). A decision is not a change for the link's snapshot (`linkState`: same statement, polarity, theme), so no "Evidence changed" appears.
- **Alternatives**: a script calling the commands (needs each keeper's access today; can fail silently on lost access).

## R5 — Web refresh

- **Decision**: After a keep, transfer, add or link succeeds, invalidate the fact queries (study Facts, project Facts panel) in addition to the insight queries.
- **Rationale**: FR-006, without reloading the page.
