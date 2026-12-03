---
description: "Tasks for spec 040, debrief data export (JSON)"
---

# Tasks: Debrief data export (JSON)

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution V). The domain is written test first, use cases run on fakes, and the e2e runs with axe. Heavy suites run on srv-dev or in CI.

Paths:
- `S/` = `apps/api/src/modules/synthesis/`
- `W/` = `apps/web/src/features/synthesis/`
- `C/` = `packages/contracts/src/`

## Phase 1: Setup

- [X] T001 Contracts in `C/debrief.ts`, exported from `C/index.ts`:
  - `DebriefExportQuery`: `language` (`Language`, optional) and `withProposed` (`'true' | 'false'`, optional, transformed to a boolean);
  - `DebriefExport` (meta id `DebriefExport`), exactly as in [data-model.md](data-model.md):
    - `format: z.literal('goodresearch.debrief-export')`, `version: z.literal(1)`;
    - `madeAt`, `language`, `withProposed`, `reader`, `about` (record of string);
    - `project`, `studies`, `numbers`, `takeaways` (nullable), `insights`, `recommendations`;
    - `nextSteps` (int[]) and `outline` (sections with `kind`, optional `group`, `insights: int[]`, `recommendations: int[]`).

## Phase 2: Foundational (blocks every story)

- [X] T002 Tests first in `S/tests/deck-export.test.ts`, for `deckContent` and `exportOf`:
  - insights and recommendations appear in the deck's order with the deck's numbers;
  - texts are in the chosen language;
  - "None" nuances become null;
  - with `withProposed`, proposed items are present with `toValidate`; without it, they are absent;
  - a recommendation's `insights` are the numbers of its shown counted insights;
  - `nextSteps` holds the validated recommendations, else those shown;
  - `outline` lists the sections of `buildDeck`'s slides, pages merged, with their item numbers;
  - an empty project gives empty lists and the outline `title`, `thanks`;
  - two calls with the same input differ only in `madeAt`.
- [X] T003 In `S/domain/deck.ts`, split `buildDeck` into `deckContent(input)` and the slide layout:
  - `deckContent(input)` gives the totals, numbered insights (worded, with `group`, `quote`, nuances), numbered recommendations (worded, with `insights` numbers), takeaways (text, draft, toValidate), nuances and steps;
  - `buildDeck(input)` keeps its output byte for byte: `S/tests/deck.test.ts` and `debrief-use-cases.test.ts` stay green.

  Extend `DeckInput`:
  - `studies[].id`;
  - `recommendations[].insights` (ids of counted linked insights, optional).
- [X] T004 `S/domain/deck-export.ts`: `exportOf(content, slides, meta)` builds the `DebriefExport`:
  - `meta` holds `{ projectId, madeAt, reader }`;
  - `about` gives an English description per part;
  - `outline` comes from the slides.

  T002 then passes.
- [X] T005 `S/application/debrief-deck.ts`:
  - `readDeck` passes study ids and the counted insight links of recommendations;
  - `deckOf` returns `content` with the slides;
  - new `debriefExport(deps, accountId, projectId, project, options, now)` returns `exportOf(...)` with `reader = !project.canChange`.

**Checkpoint**: unit tests green; deck unchanged.

## Phase 3: User Story 1, export from the Debrief tab (P1) 🎯 MVP

**Independent test**: export from the Debrief tab. The file holds the deck's items with the same values and the header fields.

- [X] T006 [US1] Tests first in `S/tests/debrief-use-cases.test.ts`:
  - the export of the fake project equals the deck shown, item for item (same statements, figures, quote and order);
  - `language: 'fr'` gives the French texts;
  - the same options twice give the same content apart from `madeAt`.
- [X] T007 [US1] `S/application/queries/debrief-queries.ts`: `export(accountId, projectId, { language?, withProposed })`:
  - project access through `projectOf`;
  - default language from `deps.sources.language`;
  - clock from deps.
- [X] T008 [US1] Wire the handler, then add the route in `S/infrastructure/debrief.routes.ts`:
  - route: `GET /api/projects/:projectId/debrief/export`, `operationId: exportDebrief`, `querystring: DebriefExportQuery`, `200: DebriefExport`;
  - wiring in `S/infrastructure/http.routes.ts` and `module.ts`, if handlers are listed there.
- [X] T009 [US1] `pnpm generate`, or orval in `packages/api-client` if needed: `openapi.json`, `exportDebrief` and the models.
- [X] T010 [US1] `W/export-debrief-dialog.tsx`:
  - a `Dialog` from `packages/ui` with:
    - a language radio group (EN/FR) and an "Include what is still to decide" checkbox;
    - Cancel and "Export (JSON)" buttons;
  - export: fetch through the generated `exportDebrief`, then save a Blob as `<slug>-debrief-<YYYY-MM-DD>.json`:
    - the slug is the lowercased name, without accents, non-alphanumerics replaced by `-`;
    - the day is the local date;
  - pending state on the button, an error `Alert` on failure, closed on success;
  - every string through Lingui.
- [X] T011 [US1] `W/debrief-tab.tsx`: an "Export (JSON)" outline button (FileJson icon) in the toolbar after "Print or save as PDF". It opens the dialog with `data.language` and the tab's `withProposed`.

**Checkpoint**: US1 works alone.

## Phase 4: User Story 2, export from the project page (P2)

- [X] T012 [US2] `apps/web/src/routes/_authenticated/projects/$projectId.tsx`: an "Export (JSON)" button in the `PageBar` `right` slot, before the tabs. It opens the same dialog with the interface locale and `withProposed: false`.

## Phase 5: User Story 3, reader and closed study (P2)

- [X] T013 [US3] Tests in `S/tests/debrief-use-cases.test.ts`:
  - a reader's export has `reader: true`, no quote, no owner, no takeaways draft, and no known name in any text;
  - with a closed study, the export has no trace of it (studies, counts, quotes), and its figures equal the reader-free deck over open studies.

  Fix anything that fails in T005.

## Phase 6: Polish and cross-cutting

- [X] T014 [P] `apps/web/e2e/debrief-export.spec.ts`, using the setup of `recommendations.spec.ts` (Playwright `waitForEvent('download')` and axe):
  - from the Debrief tab, export and parse the JSON: format, version, the insight shown;
  - from the project header, export with defaults.
- [X] T015 [P] Lingui extraction (`pnpm --filter @goodresearch/web i18n:extract`), then fill the FR catalog using the glossary:
  - "Export (JSON)" → « Exporter (JSON) »;
  - "Include what is still to decide" → « Inclure ce qui reste à décider ».
- [X] T016 [P] Docs:
  - `S/README.md`: a "Debrief export (spec 040)" section (route, content step shared with the deck, format version, reader rules);
  - `docs/agent-journeys/README.md`: mention, if it lists debrief actions;
  - `specs/040-debrief-json-export/quickstart.md` checked.
- [X] T018 [US1] FR-016, the insights' facts (requester, 2026-12-03):
  - `withFacts` in `DebriefExportQuery`, `withFacts` and `insights[].linkedFacts` in `DebriefExport`;
  - `readDeck` quotes the counted counter facts too when asked;
  - `deckOf` gives `linkedFacts` per insight (counted links whose fact counts, statement masked for a reader);
  - `exportOf` words them and masks the verbatims (none for a reader);
  - a dialog checkbox, ticked;
  - tests in `deck-export.test.ts` and `debrief-use-cases.test.ts`;
  - FR translations.
- [X] T017 `pnpm check` and `pnpm exec vitest run --project api:unit` (light); the full suite and e2e on srv-dev or in CI.

## Dependencies

- T001 → T002 to T005 → US1 (T006 to T011) → US2 (T012) and US3 (T013) → polish.
- T010 before T011 and T012.
- [P] tasks touch different files.

## Implementation strategy

MVP is US1. US2 reuses its dialog (one line of UI). US3 is mostly tests, since the deck's read already protects.
