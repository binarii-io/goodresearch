# Feature Specification: Change a linked fact's role in place on the insight page

**Feature Branch**: `046-insight-role-select`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Change a linked fact's role in place on the insight page. In the Insights tab, the selected insight's pane lists its linked facts grouped by participant, each with a badge "Supports" / "Goes against" (the role of the fact in this insight, stored on the insight ↔ fact link, not on the fact) and a separate ghost button "Move to support" / "Move to against". The requester (2026-12-13) wants to click the role itself and pick it from a drop-down list. The badge becomes, for a person who can change and a link whose role can change today (not suggested, fact accepted, changed or to decide), a compact select with the two roles; choosing the other role changes it at once (same rules as today: the insight's version, the at-least-one-supporting-fact rule, errors shown); the separate "Move to …" button goes away. Readers, suggested links and links whose fact is deleted or outside keep the plain badge. Only the insight pane's linked facts list (not the new-insight dialog, not the fact review cards)." Extended the same day to the Fact review card (see Clarifications).

## Clarifications

### Session 2026-12-13

Decided by default from the requester's request; can be revisited at `/speckit-clarify`:

- Q: Where does the role become a list? → A: Only in the selected insight's pane, in its list of linked facts.
- Q: Which links get the list? → A: The ones whose role can change today: not a suggestion, and the fact is accepted, changed or still to decide; only for a person who can change the project.
- Q: Is a confirmation needed? → A: No: choosing the other role changes it at once, as the "Move to …" button did; choosing the same role does nothing.
- Q: What happens to the "Move to …" button? → A: It goes away; the list replaces it.
- Q (requester, after trying it locally): The role on the Fact review card cannot be clicked. → A: The card's role becomes the same list.
- Q (requester): Changing a link's role marked the fact kept (spec 041 R2); what does the card do? → A: first "Keep and next"; after trying it (choosing on card 1 showed card 5 decided, as the reordered card moved), the requester chose: the role changes only the role, the card stays in place and to review, and the cards keep their numbers.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Change a fact's role from the role itself (Priority: P1)

A person reads an insight: one of its facts shows **Supports**, but in fact it goes against the insight. They click **Supports**: a short list offers **Supports** and **Goes against**. They choose **Goes against**: the fact's role in this insight changes at once, and the insight's counts and confidence follow.

**Why this priority**: it is the whole request; the role is where the eye is, and the separate button was far from it.

**Independent Test**: On an insight with two supporting facts, open the role of one, choose "Goes against": the fact now shows "Goes against", the insight counts one fact against, and no "Move to …" button remains.

**Acceptance Scenarios**:

1. **Given** a person who can change and a linked fact whose role can change, **When** they look at its role, **Then** it is a list showing the current role.
2. **Given** that list, **When** they choose the other role, **Then** the role changes in this insight only, and the insight (counts, confidence) is refreshed.
3. **Given** that list, **When** they choose the role already set, **Then** nothing is sent.
4. **Given** the only supporting fact of an insight, **When** the person chooses "Goes against", **Then** the change is refused with today's message, and the role still shows "Supports".
5. **Given** a reader, a suggested link, or a fact deleted or from a study the person cannot open, **When** they look at its role, **Then** it is the plain badge, not a list.
6. **Given** the keyboard only, **When** the person tabs to the role and opens it, **Then** they can choose a role, and the list is named so assistive technologies say what it changes.

### User Story 2 - Change the role on the Fact review card (Priority: P1)

Reviewing an insight's facts card by card, a person sees that a fact goes against the insight rather than supporting it. They open its role on the card and choose **Goes against**: the role changes, the card stays where it is, still to review, with the same number; they keep or dismiss it next.

**Why this priority**: the requester tried the pane and looked for it on the card first; the review is where the roles are checked.

**Independent Test**: On a proposed insight with two supporting facts to review, open card 1's role, choose "Goes against": card 1 still shows, "Goes against", still to review, and card 2 is the same fact as before.

**Acceptance Scenarios**:

1. **Given** a counted (not suggested, not dismissed) link whose fact is accepted, changed or to decide, and a person who can change (insight not rejected), **When** they look at the card's role, **Then** it is a list showing the current role.
2. **Given** that list, **When** they choose the other role, **Then** only the role changes: the card stays, keeps its number and its review state (to review, kept), and the change is announced.
3. **Given** the change is refused, **When** the message shows, **Then** the card stays and shows the saved role.
4. **Given** the role list has focus, **When** the person presses the arrow keys, **Then** they act on the list, never keep or dismiss the card.

### Edge Cases

- Someone else changed the insight meanwhile: the change is refused as today (stale version) and the role shown is the one saved.
- A change is being sent: the role lists and the other actions are disabled until it ends.
- The same fact in two insights: changing its role in one does not change it in the other.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: In the selected insight's list of linked facts, the role of a link whose role can change (not suggested; fact accepted, changed or to decide) MUST be a list with "Supports" and "Goes against", for a person who can change the project.
- **FR-002**: Choosing the other role MUST change the link's role at once, with today's rules (insight version, at least one supporting fact) and today's error messages; choosing the same role MUST do nothing.
- **FR-003**: The separate "Move to support" / "Move to against" button MUST go away from that list.
- **FR-004**: Readers, suggested links, and links whose fact is deleted or outside MUST keep the plain role badge.
- **FR-005**: The list MUST be operable by keyboard and carry an accessible name saying it is the fact's role in this insight.
- **FR-006**: Every text MUST exist in English and French; the control MUST come from the design system.
- **FR-007**: On the Fact review card, the role of a counted link MUST be the same list (fact accepted, changed or to decide, person can change, insight not rejected); choosing the other role MUST change only the role: the card stays in place with its number and its review state, the change is announced, and keys typed on the list are never review keys. Not in the card's undo; the role is changed back from the role itself.
- **FR-008**: Changing the role of a counted link MUST keep its review (to review, kept) and its snapshot, and make the link the person's so no later run takes the role back; linking a new fact or accepting a suggestion stays as today (kept, spec 041 R2).

### Key Entities

- **Insight ↔ fact link** (Synthesis): the role (supports, goes against) of a fact in one insight; no change to what is stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Changing a fact's role takes two clicks from the role itself.
- **SC-002**: 100% of the roles a person can change are changeable from the role, in the pane and on the card; none from a separate button.

## Assumptions

- Changing a role already exists on the server with the rules above; only the way to reach it changes.
- The new-insight dialog keeps its current controls.
- Spec 041 R2 changes for a role change only: a counted link whose role changes keeps its review; linking a new fact or accepting a suggestion is still kept. In the pane too, a role change no longer counts as a review.
