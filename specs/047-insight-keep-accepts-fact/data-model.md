# Data model: Keeping a fact in an insight accepts the fact

No schema change.

## Fact (Evidence, `evidence_facts`)

| Field | Change on a keep (fact `proposed` only) |
|---|---|
| `status` | `proposed` → `accepted` |
| `decided_by` / `decided_at` | the person who kept / the time of the keep (backfill: earliest keep) |
| `version` | + 1 |

Accepted, edited and rejected facts: unchanged.

## Usability observation (`usability_observations`) — observation facts only

Same transition as its fact (`proposed` → `accepted`, decider, `version + 1`), as Evidence's decision path does.

## Usability support (`evidence_usability_supports`) — task facts only

`figures_changed` → `false`, as `decideTaskFact` does.

## Insight ↔ fact link (Synthesis, `synthesis_insight_facts`)

Unchanged. A link is **newly kept** when, after a save, it is `counted` with review `kept` and before it was absent or not `kept`.
