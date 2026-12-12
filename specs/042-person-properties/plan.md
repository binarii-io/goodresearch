# Implementation Plan: Person properties, to classify the people of a study

**Branch**: `042-person-properties` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/042-person-properties/spec.md`

## Summary

The Research module, which owns studies and the interview schedule, gets the properties:

- **Domain** (`research/domain/person-properties.ts`, pure): `propertyKey(name)` (the fold that makes two names one property), `closeNames(query, names)` (what "Already exists" lists first), and the **StudyClassification** aggregate of a study: its ordered properties (at most 20) and its values per person (person = `nameKey` of an interviewee, the key pseudonyms already use, research R1), with `setProperties`, `setValue`, `clearValue`, `renamePerson`, and `valueKey(value)` to reuse an existing spelling.
- **Commands**: create a property (or get the existing one), rename and delete one (admins), set the study's properties (version-checked), set or clear one value (no version: one cell, last save stands, FR-015). Renaming a planned interview's person moves their values (R4).
- **Queries**: the app's properties with the number of studies using each; a study's classification (properties, values per person) for its team; the values used for a property in the team's studies with counts.
- **Fieldwork**: the session dialog reads and writes the same study classification through the Research routes: a session interviewee is a person by name (R1). Nothing changes in Ingestion.
- **Synthesis**: the Insights overview takes `by` (a property) and `value`; for each insight it counts supporting and contradicting participants per value. Values reach Synthesis through a port wired in `compose.ts`: Research gives `(study, person key, value)`, Ingestion gives `(study, person key, code)` from its pseudonyms; a participant is already `(study, code)` in Synthesis (R5).
- **Web**: the schedule gets a column per property, an **Add a property** popover with the shared list, fields in its dialog and columns in its CSV; the session dialog gets the same fields; the Insights tab gets **Break down by** and a value filter, and each card a line of groups.
- **Facts with their participants' properties** (US5, requester 2026-12-12): the `people` port gains `profilesOf(studyIds) → { studyId, code, properties: { name, value }[] }` (Research's values in each study's order, by person key, joined with Ingestion pseudonyms in `compose.ts`); an insight's links get `properties` (team only), shown on the Fact review card; the debrief JSON export's `linkedFacts` get `properties` (participant code → property name → value; none for a reader) and its format `version` becomes 2.
- No AI call, no cost.

## Technical Context

**Language/Version**: TypeScript strict, Node (repo versions)

**Primary Dependencies**: Fastify, Zod, Drizzle, React, TanStack Query, Lingui, `packages/ui` (Popover, Input, Table, Select, Badge already exist); no new dependency. Orval regenerates the client.

**Storage**: PostgreSQL; migration 0066 adds `research_person_properties`, `research_study_classifications`, `research_person_values`.

**Testing**: Vitest.
- Domain first (`person-properties.test.ts`): fold of names, close names, 20-property limit, value spelling reused, set/clear value, rename person (merge when the new name has values: the existing ones stay), removing a property drops its values.
- Use cases on fakes (`person-properties-use-cases.test.ts`): create returns the existing property, concurrent create, rename refused on a folded duplicate, delete refused when used, stale property list refused, value on a person not in the study refused, reader outside the team gets no values, suggestions limited to the team, planned interview rename moves values.
- Synthesis (`insight-use-cases.test.ts`): breakdown counts per value, `No value`, counter, survey facts out, filter by value, reader gets none.
- Integration (`api:int`): store round trip, unique folded name.
- Playwright `apps/web/e2e/person-properties.spec.ts`: add a property from the schedule, reuse it in another study, values with suggestions, CSV, breakdown in Insights, axe.

Heavy suites run on srv-dev or in CI, never on the MacBook.

**Target Platform**: The self-hosted web app.

**Performance Goals**: The schedule adds one read (the study's classification); the Insights overview adds two reads only when a breakdown is chosen.

**Constraints**: reserved content (spec 026) for values; never sent to the assistant (FR-014); folded names unique in the app.

**Scale/Scope**: ≤ 500 properties in the app, ≤ 20 a study, ≤ ~800 people a study (300 planned + 500 sessions).

## Constitution Check

| Principle | Gate | Status |
|---|---|---|
| I Spec-driven | Spec 042; Spec Kit steps run | Pass |
| II DDD | Rules in the pure Research domain; one aggregate per command (catalogue entry, or a study's classification); the planned-interview rename then the values move: two saves, ordered (R4); Synthesis reads through a port, no cross-module table | Pass |
| III Provider-agnostic | No provider involved | Pass |
| IV AI proposes, humans decide | No AI | Pass |
| V Test-first | Domain tests first in tasks | Pass |
| VI Contracts | Zod schemas in `packages/contracts/src/person-properties.ts`, insights query/card changed; OpenAPI and client regenerated | Pass |
| VII Privacy | Values reserved to the team (and admins); never in assistant inputs, deck or published documents; names only for the catalogue | Pass |
| VIII Accessible, international | Combobox-like popover with a listbox and keyboard; labels on every field; Lingui EN/FR with the glossary; axe in e2e | Pass |
| IX Simplicity | Text values only, no typed values; persons by the existing name key (no new person entity); no new dependency | Pass |

Re-checked after design: pass.

## Project Structure

### Documentation (this feature)

```text
specs/042-person-properties/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/
├── drizzle/0066_person_properties.sql
├── src/modules/research/
│   ├── domain/person-properties.ts            (new)
│   ├── application/commands/person-property-commands.ts (new)
│   ├── application/queries/person-property-queries.ts   (new)
│   ├── application/ports.ts                    (store)
│   ├── infrastructure/schema.ts                (3 tables)
│   ├── infrastructure/person-properties.drizzle-store.ts (new)
│   ├── infrastructure/http.routes.ts           (routes)
│   ├── infrastructure/module.ts                (wiring, valuesOf for Synthesis)
│   ├── tests/ (domain, use cases, fakes)
│   └── README.md
├── src/modules/ingestion/  (index: pseudonymsOf(studyIds) for compose)
├── src/modules/synthesis/
│   ├── domain/groups.ts                        (new, breakdown per value)
│   ├── application/ports.ts                    (people port)
│   └── application/queries/insight-queries.ts  (by, value, groups)
└── src/compose.ts                              (wire the people port)
packages/contracts/src/person-properties.ts (new), insights.ts
apps/web/src/features/
├── people/property-picker.tsx    (new: Add a property, shared list)
├── people/value-field.tsx        (new: value input with suggestions)
├── people/use-classification.ts  (new)
├── preparation/schedule.tsx      (columns, dialog fields, CSV)
├── fieldwork/session-dialog.tsx  (fields per interviewee, add a property)
└── synthesis/insights-tab.tsx, insight-card.tsx (Break down by, value filter, groups)
docs/domain/context-map.md (Person property, glossary)
```

**Structure Decision**: Research owns the catalogue, the study's properties and the values: it already owns studies, teams' access and the schedule, and Ingestion already depends on it. A person is the `nameKey` of an interviewee in a study, so Fieldwork and Synthesis reach the same values without a new identity.

## Complexity Tracking

None.
