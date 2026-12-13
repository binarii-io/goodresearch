# UI contract: role of a linked fact (insight pane)

| Who / link | Shown |
|---|---|
| Can change, link counted (not suggested), fact accepted, changed or to decide | Combobox "Role of this fact in the insight", value "Supports" or "Goes against" |
| Reader, suggested link, fact deleted or outside | Badge "Supports" / "Goes against" |

- Choosing the other option sends the link command `{ version, role }`; the same option sends nothing.
- No "Move to support" / "Move to against" button in the list.
- Disabled while a change of the insight is being sent.
- A refusal shows today's toast; the combobox shows the saved role.
- French: « Rôle de ce fait dans l’insight », « Soutient », « Va contre ».

## Fact review card

| Who / card | Shown |
|---|---|
| Can change (insight not rejected), counted link, fact accepted, changed or to decide | Same combobox, in the card header (not a drag handle) |
| Otherwise (suggested, dismissed, gone, reader) | Badge |

- Choosing the other role sends the link command `{ version, role }`: only the role changes; the card stays with its number and review state; announced « Soutient maintenant » / « Va maintenant contre ».
- The order of the cards does not change during the visit when a role changes.
- Arrow keys and Z on the combobox are the list's, never the review's; a click in the list is never a drag.
- Refused: toast, the card shows the saved role. Not in the undo stack; it drops the fact's older undo entries (the link is the person's now).

## API (unchanged shape)

`POST …/insights/:insightId/facts/:factId` `{ version, role }`: on a counted link, only the role changes (review and snapshot kept, origin `person`).
