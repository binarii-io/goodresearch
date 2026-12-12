# API contract: spec 041

All under `/api/projects/:projectId`, session required, Zod in `packages/contracts/src/insights.ts`, client regenerated (`pnpm generate`).

## Changed reads

### `GET /insights` (`getInsights`)

- Query: new optional `review: 'to-review' | 'done'`.
- `InsightCard` gains:
  - `number: int` — position in the project's insights (R7).
  - `review: { total, kept, dismissed, toReview }` (ints).
- `InsightsOverview` gains `review: { links, reviewed, insights, done }` (ints, rejected insights left out).

### `GET /insights/:insightId` (`getInsight`)

- `InsightLink` gains:
  - `review: 'to-review' | 'kept'`
  - `alsoIn: Id[]` — the project's other insights holding this fact (not dismissed there), for the move dialog.
  - `verbatims: { text: string, participant: string | null }[]` — empty for a reader, a study the person cannot open, or a fact without verbatims.

## New commands

### `POST /insights/:insightId/facts/:factId/review` (`reviewInsightFact`)

Body `ReviewFact`:

```ts
{ version: int, decision: 'keep' | 'dismiss' | 'reset', restore?: 'counted' | 'suggested' }
```

200 `VersionAck { version }`. Errors: 404 `INSIGHT_NOT_FOUND` (or link unknown), 409 `VERSION_CONFLICT`, 422 `INSIGHT_NEEDS_SUPPORT` (dismissing the last support of a decided insight), 400 `VALIDATION` (`restore` on a link neither dismissed nor kept), 403 for a reader.

### `POST /insights/:insightId/facts/:factId/move` (`moveInsightFact`)

Body `MoveFact`:

```ts
{ version: int, to: Id, keepHere: boolean }
```

200 `MoveFactAck`:

```ts
{ version: int, target: { id: Id, version: int }, here: 'done' | 'changed' | 'needs-support' }
```

Errors before anything is written: 404 `INSIGHT_NOT_FOUND` (source or target, or target = source), 409 `VERSION_CONFLICT` (source changed), 422 `FACT_NOT_ACCEPTED` (fact rejected, deleted or outside the project), 403 for a reader. `here` other than `done` means the target holds the fact and the source was left as it was (FR-017).

## Unchanged

`PUT/DELETE /insights/:insightId/facts/:factId` (Link/Unlink from Content), `POST /insights` (create, now writing kept links).
