# Implementation Plan: Debrief data export (JSON)

**Branch**: `040-debrief-json-export` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/040-debrief-json-export/spec.md`

## Summary

The debrief deck is built on the fly by `buildDeck` (synthesis domain) from one read of the project (`readDeck` in `application/debrief-deck.ts`). The export reuses both:

- **Same read, same rules**: the export is built from the `DeckInput` that the deck is built from, for the same person and options. Access to studies, masking for readers, what is shown, the figures with what is still to decide: all of it is already applied there.
- **One content step, two outputs**: `buildDeck` is split in two:
  - `deckContent(input)` filters, orders, numbers and words the items (insights, recommendations, takeaways, nuances, next steps, totals);
  - `buildDeck` lays this content out in slides (unchanged output);
  - the new `exportOf(content, meta)` turns it into the export.

  The file therefore holds exactly what the deck shows (SC-001), by construction.
- **One read route**: `GET /api/projects/:projectId/debrief/export?language&withProposed` returns the `DebriefExport` document. No write, no AI call, no cost.
- **Web**: one `ExportDebriefDialog` with the language and "include what is still to decide" options, opened from the project header and from the Debrief toolbar. It downloads the answer as a file named `<project-slug>-debrief-<YYYY-MM-DD>.json`.

## Technical Context

**Language/Version**: TypeScript strict, Node (repo versions)

**Primary Dependencies**: Fastify, Zod, React, TanStack Query, Lingui, `packages/ui`, all already used. Orval regenerates the client.

**Storage**: none (no table, no migration).

**Testing**: Vitest.
- Domain first (`deck-export.test.ts`):
  - the export holds the deck's items in the deck's order;
  - what is still to decide is marked;
  - recommendation → insight links are given as numbers;
  - the outline follows the slides;
  - an empty project gives empty lists;
  - `buildDeck` output is unchanged (the existing `deck.test.ts` must stay green).
- Use cases on fakes (`debrief-use-cases.test.ts`): a reader's export has no quote, no owner and masked names; a closed study gives nothing; the same options give the same content.
- Playwright: from the Debrief tab and the project header, the dialog downloads a file whose JSON parses and has the expected header.

Heavy suites run on srv-dev or in CI, never on the MacBook.

**Target Platform**: The self-hosted web app.

**Performance Goals**: The same cost as one Debrief read (one `readDeck`, one deck's content); no extra query.

**Constraints**:
- Readers follow spec 026 exactly as their deck does.
- The format is versioned (`version: 1`); any change of shape bumps it.

**Scale/Scope**: Tens of insights and recommendations, dozens of studies per project; one file of at most a few hundred kB.

## Constitution Check

| Principle | Gate | Status |
|---|---|---|
| I Spec-driven | Spec 040; Spec Kit steps run | Pass |
| II DDD | Export built in the synthesis domain from the deck's content (pure function); the query reads through the existing `readDeck`; no aggregate touched | Pass |
| III Provider-agnostic | No provider involved | Pass |
| IV AI proposes, humans decide | Only decided items unless the person includes what is still to decide; those are marked "to validate"; the AI draft only as a flagged draft | Pass |
| V Test-first | Domain tests of `exportOf` and the split of `buildDeck` come first in tasks | Pass |
| VI Contracts | `DebriefExport` and `DebriefExportQuery` in Zod; OpenAPI and client regenerated | Pass |
| VII Privacy | Same masking as the reader's deck (names, quotes, owners, draft); closed studies give nothing; the file is never stored by the app | Pass |
| VIII Accessible, international | Dialog with labelled radio group and checkbox, Lingui EN/FR, axe in e2e | Pass |
| IX Simplicity | No storage, one read route, one dialog reused at two places; the content step removes nothing from `buildDeck` | Pass |

Re-checked after design: pass.

## Project Structure

### Documentation (this feature)

```text
specs/040-debrief-json-export/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
packages/contracts/src/debrief.ts                         # DebriefExport, DebriefExportQuery
packages/api-client/                                      # regenerated (openapi.json, debrief.ts, models)
apps/api/src/modules/synthesis/
├── domain/deck.ts                                        # deckContent split out of buildDeck; DeckInput gets study ids and recommendation → insight links
├── domain/deck-export.ts                                 # exportOf(content, meta): the export document, outline, part descriptions
├── application/debrief-deck.ts                           # deckOf also returns the content; readDeck passes study ids and links
├── application/queries/debrief-queries.ts                # export(accountId, projectId, { language, withProposed })
├── infrastructure/debrief.routes.ts                      # GET /api/projects/:projectId/debrief/export
├── tests/deck-export.test.ts                             # new, domain
├── tests/debrief-use-cases.test.ts                       # reader, closed study, same content
└── README.md                                             # "Debrief export (spec 040)"
apps/web/src/
├── features/synthesis/export-debrief-dialog.tsx          # new: options + download
├── features/synthesis/debrief-tab.tsx                    # "Export (JSON)" in the toolbar
├── routes/_authenticated/projects/$projectId.tsx         # "Export (JSON)" in the header (PageBar right)
└── locales/{en,fr}/messages.po                           # extracted, FR filled
apps/web/e2e/debrief-export.spec.ts                       # new
```

**Structure Decision**: The export belongs to the synthesis module, next to the deck it mirrors; no new module.

## Complexity Tracking

No violation.
