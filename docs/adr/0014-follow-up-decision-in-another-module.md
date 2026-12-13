---
status: accepted
date: 2026-12-13
---

# ADR-0014 — A saved command may trigger a person's decision in another module, as a follow-up

Related: [spec 047](../../specs/047-insight-keep-accepts-fact/spec.md), [ADR-0003](0003-modular-monolith-ddd-light-cqrs.md).

## Context and problem statement

Spec 047: when a person keeps a fact in an insight (Synthesis), the fact, still to decide, is accepted in its study (Evidence; for an observation's fact, Usability too). AGENTS.md says a command changes one aggregate. The keep changes the Insight; the acceptance changes a Fact, owned by another module, with its own rules (study access, verbatims, people known, observation decided with its fact).

## Considered options

1. Synthesis writes the fact's status itself.
2. The web sends a second request (Evidence's decision) after the keep.
3. **After the insight is saved, Synthesis calls a source port; `compose.ts` runs Evidence's own decision command as that person.**

## Decision outcome

Option 3.

- The Synthesis command still changes and saves one aggregate, the Insight, and returns its `Result`. Only once it is saved does it hand the facts whose link it just kept (`newlyKept`) to `SynthesisSources.acceptKeptFacts`.
- `compose.ts` runs Evidence's `decisions.acceptMany` (spec 039's single path) with the person as actor: a separate command, in its own transaction, with every rule of the fact's source.
- Nothing is accepted from a rejected insight: its facts are read only.
- The follow-up never fails the first command: a refusal or an error is logged through the app's logger (ids and counts only) and the fact stays to decide, where the person can still decide it.
- It runs before the response, not as a background job: the screen refreshed after a keep shows the fact accepted. A keep of an interview fact waits for one read of its study, names and verbatims (one pass per study).
- A one-time backfill of existing data is a SQL migration (`0067_kept_facts_accepted.sql`) with the rules SQL can check: the earliest keeper who may decide in the study (a member of its team, or an admin), the interview rules (a verbatim in use, its people known), the observation and task follow-ups. It cannot check folder access, which needs the source; a person could keep a fact only from a card whose study they could open.

### Consequences

- Good: no module reads or writes another's tables; each aggregate keeps its rules; every path that keeps a link is covered by one diff.
- Bad: the two changes are not atomic. A crash between them leaves the fact to decide, which is the state before the feature and visible to the person.
- Option 1 was refused (boundaries and source rules bypassed); option 2 would leave every other path that keeps a link (transfer, add, link, new insight) to each screen, and fail when the page closes.
