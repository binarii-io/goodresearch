# UI contract: Facts sub-tab of an interview study

No API change: `GET /api/studies/:studyId/facts` (filters, page) and `PATCH /api/studies/:studyId/facts/:factId`.

| Piece | What shows | Keys |
|---|---|---|
| Mode switch | Segmented "Cards" / "List" ("Cartes" / "Liste"), Cards pressed on open | Tab, Enter/Space |
| Filters | Status, Theme, Polarity, Participant, Interview, shared by both modes | — |
| Card | article "Fact n of N": status, polarity, theme, participants, interview, statement (InlineEdit for the team), verbatims (buttons opening the interview) | — |
| Decisions (team) | Previous · Reject (cross) · Undo · Accept (heart) · Next; hint "Drag the card, or use the keys: ↑ / ↓ navigate · ← reject · → accept · Z undo" | ← reject, → accept, Z undo, ↑ ↓ navigate |
| Position | "Card n / N" | — |
| Empty | "No fact left in this filter." with counts and "See all the facts" | — |

Glossary: Cards → Cartes; List → Liste; Accept → Accepter; Reject → Refuser.
