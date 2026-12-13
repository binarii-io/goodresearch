# UI contract: the statement of a Fact review card

No API contract change: the card calls `POST /api/facts/:factId/decision` (`DecideAnyFact`, spec 039) with `decision: 'edit'`.

| State | What shows | Keyboard |
|---|---|---|
| Editable (FR-001) | The statement as a button named "Statement: <text>" | Enter or Space opens the field |
| Editing | A multiline field holding the statement (200 characters max) and the hint "Ctrl/Cmd + Enter or click away to save, Escape to cancel. The other language is translated after you save." | Ctrl/Cmd+Enter saves, Escape cancels and focuses the button again; arrows and Z stay in the field |
| Saved | The new statement; "Statement saved" announced | — |
| Refused | The field stays open with the reason under it (`role=alert`) | — |
| Read only | The statement as plain text | — |

Strings (EN → FR): "Statement" → "Énoncé"; "Statement saved" → "Énoncé enregistré"; the hint → "Ctrl/Cmd + Entrée ou cliquer ailleurs pour enregistrer, Échap pour annuler. L’autre langue est traduite après l’enregistrement."
