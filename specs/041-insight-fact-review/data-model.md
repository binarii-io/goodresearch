# Data model: Review the facts of an insight (spec 041)

## Link (Synthesis, part of the Insight aggregate) — changed

| Field | Type | Note |
|---|---|---|
| factId, role, state, origin, snapshot, by, at | unchanged | `state`: `counted \| suggested \| unlinked`; `unlinked` = dismissed |
| **review** | `to-review \| kept` | new; default `to-review` (every existing row, every run link) |
| **reviewedBy** | account id \| null | who kept or dismissed it last |
| **reviewedAt** | timestamp \| null | when |

Table `synthesis_insight_facts`: columns `review text not null default 'to-review'`, `reviewed_by text`, `reviewed_at timestamptz` (migration 0065).

### Transitions (one link)

```text
to-review ──keep──▶ kept             (suggested → counted)
to-review ──dismiss──▶ unlinked      (as Unlink; guard: a decided insight keeps one support)
kept ──dismiss──▶ unlinked
unlinked ──keep──▶ kept (counted)    (a dismissed card kept again from the Dismissed filter)
kept ──reset──▶ to-review            (Undo; restore = suggested puts a suggested link back)
unlinked ──reset(restore)──▶ to-review with state = restore (counted | suggested)
(person's link: Link, New insight, transfer, addition) ──▶ counted + kept
(run link) ──▶ to-review; a run never changes `review`, and keeps a kept link as it keeps a person's
```

Insight `version` + 1 on each transition; texts and decision unchanged (FR-024).

## Review progress (computed, not stored)

Per insight, from its links:

| Value | Rule |
|---|---|
| total | links of the insight (all states) |
| kept | `state ≠ unlinked` and `review = kept` |
| dismissed | `state = unlinked` |
| toReview | `state ≠ unlinked` and `review = to-review` |
| reviewed | kept + dismissed |
| done | toReview = 0 and reviewed > 0 |

Project totals (overview): sums over insights not rejected: `links`, `reviewed`, `insights`, `done` (FR-018).

## Insight number (computed)

`number`: 1-based position of the insight among all the project's insights in the tab's order (theme order, then creation), computed before filters.

## Move (use case, two aggregates)

Input: source insight (id, version seen), fact id, target insight id, `keepHere`.
Order: target receives the fact (counted, kept, support or its existing role) → source keeps (`keepHere`) or dismisses it. Output: source version, target id and version, `here: done | changed | needs-support`.
