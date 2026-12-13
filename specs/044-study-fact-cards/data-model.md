# Data Model: Decide the facts of an interview study card by card

No new entity, field or migration.

| Entity | Context | Read | Changed |
|---|---|---|---|
| Fact | Evidence | the study's facts page (statement, translation, polarity, theme, participants, interview, verbatims, status, version) with the filters | `status` by accept, reject, reopen (to decide) and edit (edited, with the statement); `version` + 1 at each |

Client state only (not stored): mode (`cards | list`), filters, card position (page, index), the undo stack of the visit.
