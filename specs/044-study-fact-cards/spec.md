# Feature Specification: Decide the facts of an interview study card by card

**Feature Branch**: `044-study-fact-cards`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Decide the facts of an interview study card by card, with a switch to today's list. In an interview study's Analysis tab, the Facts sub-tab gets two modes: Cards (default) and List (today's list, unchanged). Cards shows one fact at a time, as in the insight fact review (spec 041): its status, polarity, theme, participants, interview, statement (correctable in place as in spec 043) and verbatims (a click opens the verbatim in its interview); Accept (heart, Right arrow, drag right) and Reject (cross, Left arrow, drag left), Undo (Z), Previous/Next (Up/Down arrows), a position "Card n / N". The filters (status, theme, polarity, participant, interview) are shared by both modes; Cards starts on the facts to decide. Requester 2026-12-13: cards by default, switch between the two; no creating insights nor transferring to insights from here (left for a v2); only interview studies (not surveys or usability tests, not the facts of one open interview)."

## Clarifications

### Session 2026-12-13

- Q: Which screens get the cards? → A: Only the **Facts** sub-tab of an interview study's Analysis tab (requester). Survey and usability studies, and the facts of one open interview, keep their list.
- Q: Which mode opens? → A: **Cards**, every time the Facts sub-tab opens; the person switches to **List** and back. The mode chosen stays while the person stays in the Analysis tab.
- Q: What do Keep and Dismiss mean here? → A: The study's own decisions: **Accept** (right) and **Reject** (left), the same as the Accept and Reject buttons of the list (spec 039).
- Q: Can a fact be added to an insight or a new insight created from a card? → A: No, left for a v2 (requester).
- Q: What does Undo restore? → A: The fact's decision before the person's last decision in this visit: to decide (reopened), accepted, or rejected; one at a time, most recent first.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Decide the facts one card at a time (Priority: P1)

A person opens the Facts sub-tab of an interview study's Analysis. The facts show as cards, one at a time, starting with the facts still to decide. A card shows the fact's status, polarity, theme, participants, interview, statement and verbatims. The person reads and decides: **Accept** (heart, Right arrow, drag right) or **Reject** (cross, Left arrow, drag left); the next card comes. **Undo** (Z) takes back the last decision; **Previous** and **Next** (Up and Down arrows) move between cards. A click on a verbatim opens it in its interview, as in the list.

**Why this priority**: an analysis proposes dozens of facts per interview; deciding them in a long list is slow and tiring. One focused card at a time, with keys, is the request.

**Independent Test**: In a study with 10 facts to decide, open Facts: the first card shows with "Card 1 / 10"; accept 6 with the Right arrow, reject 3 with the Left arrow, undo the last rejection with Z; the status filter's counts and the Analysis numbers show 6 accepted, 2 rejected, 2 to decide.

**Acceptance Scenarios**:

1. **Given** an interview study with facts, **When** the person opens the Facts sub-tab, **Then** it shows in Cards mode, on the facts to decide, with the first card and "Card 1 / N".
2. **Given** a card, **When** the person accepts it (button, Right arrow, drag right), **Then** the fact is accepted as with the list's Accept, and the next card of the filter shows.
3. **Given** a card, **When** the person rejects it (button, Left arrow, drag left), **Then** the fact is rejected as with the list's Reject, and the next card shows.
4. **Given** a decision just taken, **When** the person undoes it (button or Z), **Then** the fact gets back its decision from before (to decide, accepted or rejected) and its card shows again.
5. **Given** cards, **When** the person presses Up or Down, or Previous or Next, **Then** the previous or next card of the filter shows, round the ends.
6. **Given** no card left in the filter, **When** the last one is decided, **Then** the pane says so with the counts (to decide, accepted, rejected) and offers to see all the facts.
7. **Given** a card, **When** the person clicks a verbatim, **Then** the interview opens on that verbatim, as from the list.
8. **Given** a person who can only read the study, **When** they open Facts, **Then** they see the cards and move between them, without any decision.

---

### User Story 2 - Switch between cards and the list (Priority: P1)

Above the facts, a switch **Cards / List** changes the mode. List is today's list, unchanged (all its actions, Accept all shown, pages). The filters (status, theme, polarity, participant, interview) stay the same when switching, so the person can check a set of facts in the list and decide them in cards.

**Why this priority**: the list stays the best view to scan, search and accept many facts at once; the requester wants both.

**Independent Test**: Filter on one interview in Cards, switch to List: the list shows that interview's facts; switch back: the cards show the same filter.

**Acceptance Scenarios**:

1. **Given** the Facts sub-tab, **When** the person chooses List, **Then** today's list shows with its actions; **When** they choose Cards, **Then** the cards show again.
2. **Given** filters chosen in one mode, **When** the person switches, **Then** the same filters apply in the other.
3. **Given** a mode chosen, **When** the person opens an interview and comes back to the Facts sub-tab, **Then** the same mode shows.

---

### User Story 3 - Correct a fact's statement from its card (Priority: P2)

On a card, the statement is almost right. The person clicks it, corrects it in place and saves (Ctrl/Cmd+Enter or clicking away; Escape cancels), as in the insight fact review (spec 043). The fact becomes edited, a decided fact.

**Why this priority**: the same need as spec 043 at the moment facts are decided; the full edit dialog stays available from the list.

**Independent Test**: On a card to decide, correct the statement and save: the card shows the new statement and the fact is Edited.

**Acceptance Scenarios**:

1. **Given** a card the person can change, **When** they click the statement, change it and save, **Then** the fact's statement is saved in their language (the other translated behind) and the fact is edited.
2. **Given** the field open, **When** the person types arrows or Z, **Then** no card is decided, undone or changed.
3. **Given** a refused correction (a name, empty, too long, changed meanwhile), **When** it is saved, **Then** the field stays open with the reason.

### Edge Cases

- More facts than one page of the list: the cards go through every fact of the filter, page after page; "Card n / N" counts the whole filter.
- A fact changed by someone else meanwhile: the decision is refused, the person is told and the cards are refreshed.
- A fact accepted in the filter "To decide" leaves it: the next card takes its place; in "All", the person moves to the next card.
- Verbatims hidden (study not anonymised, person outside the team): the card says so, as the list does.
- Keys typed in a field, a dialog or a menu never decide a card.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Facts sub-tab of an interview study's Analysis MUST offer two modes, **Cards** and **List**, with Cards shown when the sub-tab opens; the mode chosen MUST stay during the visit of the study's Analysis.
- **FR-002**: List MUST be today's list, unchanged except that its filters are the shared ones (so it opens on the status the cards use).
- **FR-003**: The filters status, theme, polarity, participant and interview MUST be shared by both modes; Cards MUST start on the status **To decide** for a person who can change the study, on **Accepted** for a reader (as the list does).
- **FR-004**: Cards MUST show one fact at a time with its status, polarity, theme, participants, interview, statement in the person's language (with the translation note as in the list) and verbatims; a click on a verbatim MUST open it in its interview.
- **FR-005**: A person who can change the study MUST be able to **accept** a card (heart button, Right arrow, drag or swipe right) and **reject** it (cross button, Left arrow, drag or swipe left), with the same rules and results as the list's Accept and Reject.
- **FR-006**: **Undo** (button or Z) MUST restore the decision the fact had before the person's last decision in this visit (to decide, accepted or rejected), most recent first, one at a time.
- **FR-007**: **Previous** and **Next** (buttons, Up and Down arrows) MUST move between the cards of the filter, round the ends, across pages; the position "Card n / N" MUST count the whole filter.
- **FR-008**: After a decision, the next card of the filter MUST show; when no card is left, the pane MUST say so with the counts and offer to show all the facts.
- **FR-009**: A person who can change the study MUST be able to correct the card's statement in place (spec 043): Ctrl/Cmd+Enter or leaving saves, Escape cancels; the fact becomes edited; a refusal keeps the field open with the reason.
- **FR-010**: Keyboard shortcuts MUST not act while the focus is in a text field, a dialog or a menu; every action MUST also be a visible button; each decision MUST be announced to assistive technologies.
- **FR-011**: A decision on a fact changed meanwhile MUST be refused; the person MUST be told and the cards refreshed.
- **FR-012**: A person who can only read the study MUST see the cards and move between them without any decision or correction.
- **FR-013**: The cards MUST NOT offer to add a fact to an insight, transfer it, or create an insight (v2).
- **FR-014**: The feature MUST make no new AI call (a correction's translation is the existing step of an edited fact); the cards MUST load only the facts of the filter's page shown.
- **FR-015**: Every text MUST exist in English and French with the terms of the bilingual glossary; every piece of interface MUST come from the design system.

### Key Entities

- **Fact** (Evidence): statement (English, French), status (to decide, accepted, edited, rejected), polarity, theme, participants, interview, verbatims, version. Decided here as in the list; no new data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person decides 20 facts in cards in under 2 minutes using only the keyboard.
- **SC-002**: 100% of decisions taken in cards show the same in the list after switching.
- **SC-003**: No decision is ever triggered by typing in a field.
- **SC-004**: Switching mode keeps the filters 100% of the time.

## Assumptions

- Reuses the study's existing fact decisions (accept, reject, reopen, edit) and the existing list of facts with its filters and pages; no server, contract, data or migration change.
- The card's look follows the insight fact review (spec 041) so both reviews feel the same.
- Only interview studies; survey and usability studies keep their lists; the facts of one open interview keep their view.
