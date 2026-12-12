---
description: "Tasks for spec 042, person properties"
---

# Tasks: Person properties, to classify the people of a study

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution V). The domain is written test first, use cases run on fakes, the e2e runs with axe. Heavy suites run on srv-dev or in CI, never on the MacBook.

Paths:
- `R/` = `apps/api/src/modules/research/`
- `S/` = `apps/api/src/modules/synthesis/`
- `C/` = `packages/contracts/src/`
- `W/` = `apps/web/src/features/`

## Phase 1: Setup

- [X] T001 Drizzle schema in `R/infrastructure/schema.ts`: `researchPersonProperties` (id pk, name, name_key unique, created_by → auth_users set null, created_at, version), `researchStudyClassifications` (study_id pk → research_studies cascade, property_ids jsonb string[], version, updated_by, updated_at), `researchPersonValues` (study_id → research_studies cascade, person_key, property_id → research_person_properties cascade, value, value_key, set_by, set_at; pk (study_id, person_key, property_id); index (property_id, value_key)).
- [X] T002 Migration `apps/api/drizzle/0066_person_properties.sql` generated with `pnpm --filter @goodresearch/api db:generate`.

## Phase 2: Foundational (blocks every story)

- [X] T003 Tests first in `R/tests/person-properties.test.ts` for `R/domain/person-properties.ts`: `propertyKey` ("Département", "DEPARTMENT ", "department." → same key); `closeNames` order (same key, prefix either way, ≤ 2 edits for keys of 4+ letters, then alphabetical); name 1–60 else `VALIDATION`; `StudyClassification.setProperties` (≤ 20 else `TOO_MANY_PROPERTIES`, duplicates refused, removed property drops its values, version + 1); `setValue` (property not in study → `PROPERTY_NOT_IN_STUDY`; value trimmed 1–120 else `VALIDATION`; given spelling is written); `clearValue`; `renamePerson` (values move; properties the new key already holds stay); `valueKey` fold.
- [X] T004 Domain `R/domain/person-properties.ts` (pure): `propertyKey`, `valueKey`, `closeNames`, `PersonProperty` (create, rename), `StudyClassification` (empty, setProperties, setValue, clearValue, renamePerson) until T003 passes.
- [X] T005 Ports in `R/application/ports.ts`: `PersonPropertyStore` (list with studies count, byKey, byId, create (unique key: returns the existing on conflict), save, delete, classification(studyId), saveClassification (version check), valuesUsed(teamId, propertyId) with people count, valuesByKey(studyIds, propertyId), propertiesOf(studyIds), usedBy(propertyId)); fake in `R/tests/fakes/in-memory-person-properties.ts`.
- [X] T006 Drizzle store `R/infrastructure/person-properties.drizzle-store.ts` implementing T005 (values rows rewritten per changed person in one transaction with the classification's version).
- [X] T007 Contracts `C/person-properties.ts` (exactly [contracts/api.md](contracts/api.md)) exported from `C/index.ts`; insights changes in `C/insights.ts`: `InsightsQuery.by?`, `InsightsQuery.value?`, `InsightsOverview.properties`, `InsightCard.groups?`.

## Phase 3: User Story 1 — Add a property to a study, reusing what exists (P1)

**Independent test**: create "Department" in a study's schedule; in another study, "dep" lists it first; "department " reuses it.

- [X] T008 [US1] Use case tests in `R/tests/person-properties-use-cases.test.ts`: list (close first, studies count); create returns the existing for a folded duplicate; a 501st property → `TOO_MANY_PROPERTIES`; two creates at once → one property; set study properties (stale version → `STALE`; cannot change the study → `FORBIDDEN`); rename by admin (duplicate → `DUPLICATE` with the existing name; non-admin → `FORBIDDEN`); delete by admin refused while used (`IN_USE`).
- [X] T009 [US1] Commands `R/application/commands/person-property-commands.ts` (createProperty, renameProperty, deleteProperty, setStudyProperties) and queries `R/application/queries/person-property-queries.ts` (listProperties, classification) until T008 passes.
- [X] T010 [US1] Routes in `R/infrastructure/http.routes.ts`: `GET/POST /api/person-properties`, `PATCH/DELETE /api/person-properties/:id`, `GET /api/studies/:studyId/classification`, `PUT /api/studies/:studyId/classification/properties`; wiring in `R/infrastructure/module.ts`. `pnpm generate`.
- [X] T011 [US1] Web `W/people/use-classification.ts` (classification query, property mutations, refresh) and `W/people/property-picker.tsx` (Popover, search input, listbox: close names first with "Already exists" and "Used by {n} studies", last option "Create “{name}”"; keyboard; a create that returns an existing property selects it; for admins, a property used by no study has **Delete** in the list, FR-013).
- [X] T012 [US1] Schedule `W/preparation/schedule.tsx`: **Add a property** next to **Plan an interview**; a column per property after Notes, header menu with Move left/right, **Rename** (admins, FR-013) and Remove from this study (confirmation with the number of people with a value).

## Phase 4: User Story 2 — Give each person a value (P1)

**Independent test**: "Sales" proposed after "sa"; "sales" saved as "Sales"; CSV column.

- [X] T013 [US2] Use case tests: set value (person not an interviewee of the study → `PERSON_NOT_IN_STUDY`; existing spelling in the team reused; clear removes; stale save retried); suggestions limited to the team's studies, most people first, folded prefix/contained; a reader outside the team gets no classification (`FORBIDDEN`); planned interview rename moves values (schedule command → `renamePerson`).
- [X] T014 [US2] Commands `setValue` (retry ×3 on stale) and query `suggestions`; the people of a study = planned interviews' persons + session interviewees (port `interviewees(studyId)` late-bound in `apps/api/src/compose.ts` from Ingestion's public API); schedule update command moves values on rename (`R/application/commands/preparation-commands.ts`). Routes `PUT …/classification/values`, `GET …/classification/suggestions`. `pnpm generate`.
- [X] T015 [US2] Web `W/people/value-field.tsx` (Input + suggestions listbox, saves on Enter/blur, Escape cancels, aria-live "Saved"); schedule cells edit in place with it; the planned interview dialog gets one field per property; CSV adds a column per property.

## Phase 5: User Story 3 — Classify the participants of the sessions (P2)

**Independent test**: a session linked to a planned interview with "Sales" shows "Sales"; a test session's participant gets "Designer".

- [X] T016 [US3] Ingestion public API (`apps/api/src/modules/ingestion/index.ts` through `module.ts`): `interviewees(studyId) → string[]` and `pseudonymsOf(studyIds) → { studyId, key, code }[]` (queries only).
- [X] T017 [US3] Web `W/fieldwork/session-dialog.tsx`: under each interviewee, the study's properties with `ValueField`, and **Add a property** (shared picker); shown to people who can change the study.

## Phase 6: User Story 4 — Break the insights down by group (P2)

**Independent test**: "Break down by Department" shows "Sales 2 · No value 1"; filter Sales.

- [X] T018 [US4] Tests first in `S/tests/groups.test.ts` for `S/domain/groups.ts`: counts distinct (study, code) per value over counted support and counter links; suggested and unlinked out; survey facts out; null = No value, last; order by participants.
- [X] T019 [US4] Domain `S/domain/groups.ts` until T018 passes.
- [X] T020 [US4] Port `people` in `S/application/ports.ts` (`propertiesOf(studyIds)`, `valuesOf(studyIds, propertyId) → { studyId, code, value }[]`), fake in `S/tests/fakes`, wired in `apps/api/src/compose.ts` (Research valuesByKey joined with Ingestion pseudonymsOf on (studyId, key)).
- [X] T021 [US4] Tests in `S/tests/insight-use-cases.test.ts` then `S/application/queries/insight-queries.ts`: overview `properties` (empty for readers), `groups` per card when `by` is set (none for readers), filter `value` (`-` = No value), totals follow; route query params in `S/infrastructure/http.routes.ts`. `pnpm generate`.
- [X] T022 [US4] Web `W/synthesis/insights-tab.tsx` (**Break down by** Choice, value Choice when set) and `W/synthesis/insight-card.tsx` (a line "Sales 2 · Support 1 · No value 1", against in destructive tone when any; a note "Survey respondents are not counted" when the project has survey facts, US4 AC4).

## Phase 6b: User Story 5 — A fact's participant properties, shown and exported (P2)

**Independent test**: "Department: Sales" under P01 on a Fact review card; the debrief JSON gives `properties` per fact.

- [X] T028 [US5] Research `personValues.profiles(studyIds)` (values per person key with property names, in each study's order) in `R/infrastructure/module.ts`; `people.profilesOf` in `S/application/ports.ts`, wired in `apps/api/src/compose.ts` with Ingestion `pseudonymsOf`.
- [X] T029 [US5] Tests then code: insight detail links get `properties` (team only, none for a reader) in `S/application/queries/insight-queries.ts`, contract `InsightLink.properties` in `C/insights.ts`.
- [X] T030 [US5] Tests then code: debrief export `linkedFacts[].properties` (none for a reader, none for survey facts), `version: 2`, `about.linkedFacts` text, in `S/application/debrief-deck.ts`, `S/domain/deck.ts`, `S/domain/deck-export.ts`, `C/debrief.ts`.
- [X] T031 [US5] Web: the Fact review card shows the values under the participant (`W/synthesis/fact-review.tsx`); `pnpm generate`, i18n.

## Phase 7: Polish

- [X] T023 Lingui: `pnpm --filter @goodresearch/web i18n:extract`, French with the glossary of research R7 (0 missing).
- [X] T024 Docs: `R/README.md` section "Person properties (spec 042)", `S/README.md` breakdown, `docs/domain/context-map.md` (Person property, Study classification = the properties a study uses and its people's values, glossary rows), assistant never told names or values (check no new assistant input).
- [X] T025 Integration test `apps/api/tests/research.int.test.ts` (or new file): store round trip, unique folded name, values cascade with the study.
- [X] T026 E2E `apps/web/e2e/person-properties.spec.ts` per quickstart, with axe (run on srv-dev or CI).
- [X] T027 Checks (T025 and T026 are written; they run on srv-dev or in CI, never on the MacBook): api:unit, `tsc` api and web, Biome, depcruise, knip; rebuild the local stack.

## Dependencies

Setup → Foundational → US1 → US2 → US3 → US4 → Polish. US3 needs US2's value field; US4 needs values (US2) and the Ingestion read (T016).

## Parallel opportunities

T003/T007 in parallel; T011 and T008–T010 after T007; T018–T019 in parallel with US2–US3.

## Implementation strategy

MVP = US1 + US2 (the schedule classified and exported), then US3, then US4.
