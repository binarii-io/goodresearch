# Research: Person properties (spec 042)

## R1 — Who is a person of a study

- **Decision**: a person is an interviewee of a study known by `nameKey(name)` (`@goodresearch/shared`): the key Ingestion's pseudonyms already use (`ingestion_pseudonyms.name_key`). A planned interview's person to interview and a session's interviewee with the same key are one person.
- **Rationale**: linked planned interviews and sessions already share their names (spec 009 planned sync); the participant code of a fact maps back to the same key through the pseudonyms, so Synthesis can reach the values without a new identity.
- **Alternatives**: values per planned interview and per roster entry, with a link rule (two sources of truth, conflicts on linking); a new Person entity (a migration of every roster, out of scope).

## R2 — Same property, close property

- **Decision**: `propertyKey(name)` = `nameKey` lowercased, punctuation removed, spaces collapsed; unique in the app (unique index on `name_key`). Close names: same key first, then names whose key starts with the query's key or the other way round, then abbreviations (same first letter, the other letters in order, 3 letters or more: "dept" for "department"), then keys one or two edits apart (Levenshtein ≤ 2 for keys of 4 letters or more), then the others alphabetically.
- **Rationale**: the requester's example ("Department", "Dept", "Département"); the lexicon (spec 010) already treats one or two letters apart as close.
- **Alternatives**: AI similarity (no AI wanted, names reserved); exact match only (misses the point).

## R3 — Values

- **Decision**: text, 1–120 characters; the same fold as R2 makes two spellings one value: saving a value equal once folded to a value already used for that property in the team's studies writes the existing spelling. Suggestions are the team's values for that property, by number of people, then alphabetically, filtered by the folded query (prefix or contained).
- **Rationale**: requester: "Sales" not "sales" or "Sale"; values are reserved to the team (FR-012).

## R4 — Renaming a person to interview

- **Decision**: the schedule's update command saves the planned interview, then copies the values of the old key to the new one (review of PR #62: the old key keeps them, as facts already analysed and a session's interviewee may still use the old name) in the study's classification (two aggregates, two saves, values after; a failure of the second leaves values under the old name, recoverable by renaming back). When the new key already has values, those stay and the old key's fill only the empty properties.
- **Alternatives**: one transaction over two aggregates (against principle II).

## R5 — Breakdown in Synthesis

- **Decision**: Synthesis gets a port `people.valuesOf(studyIds, propertyId) → { studyId, code, value }[]`, wired in `compose.ts` from Research (`valuesByKey(studyIds, propertyId) → { studyId, key, value }`) and Ingestion (`pseudonymsOf(studyIds) → { studyId, key, code }`). The overview counts, per insight, the distinct `(studyId, code)` of counted support and counter facts per value; `null` = No value. The list of properties offered is the properties of the project's studies, through the same port (`propertiesOf(studyIds)`).
- **Rationale**: Synthesis already keys participants by `(studyId, code)`; no module reads another's tables.
- **Reserved**: the overview returns no groups and no properties to a reader (spec 026 `reader`).

## R6 — Concurrency

- **Decision**: the study's property list carries the classification's version (stale → 409 "changed meanwhile"); a value is set without a version: the command reloads and retries up to 3 times on a stale save, so two people editing different cells never conflict.

## R7 — UI

- **Decision**: **Add a property** is a `Dialog` (the pattern of spec 041's move dialog) with a search `Input` and the app's properties as buttons (close ones first, "Already exists", studies count), then "Create “…”" when no property has the folded name; Enter picks the same name or creates it. A value is an `Input` with a native `datalist` of the team's values (keyboard and screen readers come with it), saved on Enter or when the field is left, Escape puts it back. The schedule's cells are edited in place with the same field; the dialog has one field per property.
- **Glossary**: Person property = Propriété ; Add a property = Ajouter une propriété ; Already exists = Existe déjà ; Used by {n} studies = Utilisée dans {n} études ; Break down by = Découper par ; No value = Sans valeur.
