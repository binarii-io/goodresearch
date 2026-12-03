# Data model: Debrief data export (JSON)

There is no storage. This file describes the exported document (`DebriefExport`, format version 1). The texts are in `language`. Values follow the deck's rules (spec 015) for the same person and options.

## DebriefExport

| Field | Type | Notes |
|---|---|---|
| `format` | `"goodresearch.debrief-export"` | What the file is |
| `version` | `1` | Bumped on any change of shape |
| `madeAt` | ISO date-time | When it was read |
| `language` | `en \| fr` | Language of every content text |
| `withProposed` | boolean | Items still to decide included (marked `toValidate`) |
| `reader` | boolean | Exported by a reader outside the team: no quotes, no owners, names masked |
| `withFacts` | boolean | Each insight gives its `linkedFacts` |
| `about` | `Record<part, string>` | English description of each part below |
| `project` | `{ id, name, goal, team: string \| null }` | |
| `studies` | `Study[]` | Only the studies the person can open |
| `numbers` | `Numbers` | |
| `takeaways` | `Takeaways \| null` | `null` when there is nothing to show |
| `insights` | `Insight[]` | Deck order (most solid first), numbered from 1 |
| `recommendations` | `Recommendation[]` | Deck order (priority, then support), numbered from 1 |
| `nextSteps` | `number[]` | Recommendation numbers listed under "who does what" |
| `outline` | `Section[]` | The deck's sections in order |

### Study

`id`, `name`, `type` (`interviews \| survey \| usability`), `interviews` (retained interviews, sessions or responses), `first` and `last` (dates or null), `themes` (string[]), `questions` (int), `participants` (int, with decided facts), `participantsToValidate` (int, known only from facts still to decide; 0 unless `withProposed`).

### Numbers

`studies`, `interviews`, `participants` (with those to validate when `withProposed`), `participantsToValidate`, `themes` (distinct), `first`, `last`, `insights`, `recommendations` (the counts shown).

### Takeaways

`text` (string), `draft` (boolean: the AI draft, not validated), `toValidate` (int: items still to decide the saved text rests on).

### Insight

`number`, `id`, `status` (`validated \| edited \| proposed`), `toValidate` (status is proposed), `group` (`works \| blocks \| findings`), `theme` (string or null), `statement`, `description`, `level` (`high \| medium \| low`), `polarity` (`positive \| negative \| neutral \| mixed`), `support`, `counter`, `panel`, `facts` (ints), `counterEvidence` and `minorityView` (string or null; "None" is null), `quote` (`{ participant, text }` or null; never for a reader). With `withFacts`: `linkedFacts` (LinkedFact[]).

### LinkedFact

A counted link of the insight whose fact counts as its figures do: `id`, `role` (`support | counter`), `status` (`accepted | edited | proposed`), `toValidate`, `studyId`, `source` (`interview | survey | usability`), `participants` (codes as the source gives them; for a reader, neutral labels `Participant 1`…, the same person keeping the same label in the file, since a usability session not anonymised names its participant), `statement`, `verbatims` (`{ participant, text }[]`, in full, known names masked; empty for a reader).

### Recommendation

`number`, `id`, `status`, `toValidate`, `action`, `successMeasure` (string or null), `kind` (`build \| test \| investigate`), `impact` and `effort` (`high \| medium \| low`), `priority` (int), `evidence` (level or null), `owner` (string or null: to assign, or withheld for a reader), `insights` (numbers of the shown insights it rests on).

### Section

`kind`: one of
- `title`, `takeaways`, `context`, `method`, `numbers`;
- `insightsAtAGlance`, with `group`;
- `insight`, `nuances`, `recommendations`, `matrix`, `nextSteps`, `thanks`.

Each section also has `insights` (number[]) and `recommendations` (number[]), with the items it shows (empty when none).

## Rules

- Same content as the deck built with the same `language` and `withProposed` (FR-005 to FR-007).
- A section without content is absent from `outline`; its list is empty in the parts.
- Two exports with the same options and data differ only in `madeAt` (FR-013).
