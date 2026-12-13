# Research: Change a linked fact's role in place

## R1. Control

- **Decision**: the design-system `Select` (`size="sm"`), the trigger showing the role, items "Supports" and "Goes against"; accessible name "Role of this fact in the insight".
- **Rationale**: a list of two exclusive values is a select; it is what the requester described ("click, drop-down list, choose") and is already used for in-row choices (survey open answers' theme).
- **Alternatives considered**: a `DropdownMenu` with radio items on the badge (more code, a menu is for actions); keeping the toggle button (the request is to act on the role itself).

## R2. Which links

- **Decision**: the select replaces the badge exactly where the "Move to …" button was offered: person can change, link not suggested, fact `accepted`, `changed` or `to-decide`. Elsewhere the badge stays.
- **Rationale**: same rules as today, no new path to the server; a suggested link keeps "Accept" / "Dismiss".

## R3. Saving and refusals

- **Decision**: on a new value different from the saved role, call the existing `onRole(link, role)` (link command with the insight version). The select's value is the saved role (controlled), so a refused change (`INSIGHT_NEEDS_SUPPORT`, stale version) leaves the saved role shown, with today's toast. Disabled while `busy`.
- **Alternatives considered**: optimistic local state (would show a role that was not saved).

## R4. Fact review card (requester, after trying it)

- **Decision**: the card's role is the same select, for a counted link only. Choosing the other role changes only the role: the domain's `linkFact` keeps a counted link's review and snapshot (origin becomes `person` so no run takes the role back); a new link or an accepted suggestion is still kept (spec 041 R2). The card stays, still to review. The order of the cards is taken once per insight (supporting first, then against, as spec 041 FR-011), so a fact whose role changes keeps its number. The review's key guard also ignores keys typed on a combobox; a press in the list's popup (rendered outside the card) never starts a drag.
- **Alternatives considered**: "keep with this role and move on" (first try: the role change re-sorted the card, so card 1 showed as card 5 decided; the requester chose to stay on the card).
