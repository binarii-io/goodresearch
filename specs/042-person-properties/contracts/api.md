# API contract: Person properties (spec 042)

All bodies validated with Zod (`packages/contracts/src/person-properties.ts`).

| Method | Path | Body / query | Answer | Who |
|---|---|---|---|---|
| GET | `/api/person-properties` | `q?` | `{ properties: [{ id, name, studies }] }` (close to `q` first, R2) | any member |
| POST | `/api/person-properties` | `{ name }` | `{ id, name, created }` (existing one when the key exists) | any member |
| PATCH | `/api/person-properties/:id` | `{ name, version }` | `{ version }`; 409 `DUPLICATE` names the existing | admin |
| DELETE | `/api/person-properties/:id` | | 204; 409 `IN_USE` | admin |
| GET | `/api/studies/:studyId/classification` | | `{ version, properties: [{ id, name }], people: [{ key, values: { [propertyId]: value } }] }` | study's team, admins |
| PUT | `/api/studies/:studyId/classification/properties` | `{ version, propertyIds }` | `{ version }`; 409 stale | can change the study |
| PUT | `/api/studies/:studyId/classification/values` | `{ person (name), propertyId, value \| null }` | `{ version, value }` (spelling saved) | can change the study; person must be an interviewee of the study |
| GET | `/api/studies/:studyId/classification/suggestions` | `propertyId, q?` | `{ values: [{ value, people }] }` (the team's studies) | study's team, admins |

Insights (changed): `GET /api/projects/:projectId/insights` takes `by?` (property id) and `value?` (a value, or `-` for No value); `InsightsOverview` adds `properties: [{ id, name }]` (empty for readers), `values` (the chosen property's values, by participants) and `surveysLeftOut` and each `InsightCard` adds `groups?: [{ value: string | null, support, counter }]` when `by` is set.

Facts (US5): `InsightLink.properties: [{ name, value }]` (the fact's participant, in the study's order; empty for a reader). Debrief export (`DebriefExport`, `version: 2`): each `linkedFacts[]` gives `properties: { [participantCode]: { [propertyName]: value } }` (empty for survey facts and in a reader's export).
