# API contract: Debrief data export

## `GET /api/projects/:projectId/debrief/export`

`operationId: exportDebrief`, tag `debrief`, session required (same guard as `getDebrief`).

**Query** (`DebriefExportQuery`):

| Name | Values | Default |
|---|---|---|
| `language` | `en`, `fr` | the person's language |
| `withProposed` | `true`, `false` | `false` |
| `withFacts` | `true`, `false` | `false` (the web ticks it by default) |

**200**: `DebriefExport` (see [data-model.md](../data-model.md)), `application/json`.

**Errors**: as `getDebrief`:
- `PROJECT_NOT_FOUND` (404) when the project does not exist or the person cannot open it;
- `VALIDATION_FAILED` (400) for a bad query.

**Side effects**: none. Nothing is written, there is no AI call and no usage record.

## Web

- `ExportDebriefDialog({ projectId, projectName, language, withProposed })` holds:
  - a radio group for the language;
  - an "Include what is still to decide" checkbox;
  - an "Include the facts of the insights" checkbox, ticked;
  - an "Export (JSON)" button, which fetches the export and saves `<slug>-debrief-<YYYY-MM-DD>.json`;
  - an error alert on failure.
- Opened from:
  - the Debrief toolbar ("Export (JSON)", options from the tab);
  - the project header ("Export (JSON)", validated only).
