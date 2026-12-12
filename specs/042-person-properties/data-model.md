# Data model: Person properties (spec 042)

## PersonProperty (Research, catalogue entry; one aggregate each)

| Field | Rule |
|---|---|
| id | app id |
| name | 1–60 characters, trimmed |
| nameKey | `propertyKey(name)`, unique in the app (R2) |
| createdBy, createdAt | |
| version | |

Transitions: `create` (or the existing one with the same key; refused `TOO_MANY_PROPERTIES` past 500 in the app), `rename` (admins; refused `DUPLICATE` when the key exists elsewhere), `delete` (admins; refused `IN_USE` while a study uses it).

## StudyClassification (Research, one per study, created on first use)

| Field | Rule |
|---|---|
| studyId | |
| properties | ordered property ids, ≤ 20, no duplicate |
| values | per person key (R1) per property id: `{ value (1–120), by, at }` |
| updatedBy, updatedAt | who changed the list last (FR-015) |
| version | |

- `setProperties(ids)`: ≤ 20, unique; values of a removed property are dropped.
- `setValue(person, propertyId, value, spelling)`: property in the study; value trimmed, 1–120; `spelling` = the existing spelling for the same folded value (R3) if any.
- `clearValue(person, propertyId)`.
- `renamePerson(from, to)`: values of `from` are copied to `to` and kept under `from` (a session's interviewee may still bear it, and facts analysed under it find the values by it); properties `to` already holds stay.
- Errors: `VALIDATION`, `PROPERTY_NOT_IN_STUDY`, `TOO_MANY_PROPERTIES`.

## Storage (migration 0066)

- `research_person_properties` (id pk, name, name_key unique, created_by, created_at, version)
- `research_study_classifications` (study_id pk → research_studies cascade, property_ids jsonb, version, updated_by, updated_at)
- `research_person_values` (study_id, person_key, property_id → research_person_properties, value, value_key, set_by, set_at; pk (study_id, person_key, property_id); index (property_id, value_key))

## Breakdown (Synthesis, computed)

`groups(insight, valueOf)` → `{ value: string | null, support: number, counter: number }[]`, most participants first, `null` last; distinct `(studyId, code)` over counted links only; survey facts out.
