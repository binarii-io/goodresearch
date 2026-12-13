# Feature Specification: Correct a fact's statement during the fact review

**Feature Branch**: `043-fact-statement-edit`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Correct the statement of a fact in place while reviewing the facts of an insight card by card (follow-up of spec 041). When reviewing the facts of an insight one card at a time (keep/dismiss), the fact's statement is sometimes not quite right; the person wants to fix its wording on the spot, without leaving the review. Behaviour validated locally by the requester: the statement on the card is clickable and turns into a field (multiline, 200 characters max); Ctrl/Cmd+Enter or leaving the field saves, Escape cancels; keys typed in the field never decide the card and the field is not draggable; the save is the existing edit decision on a fact of any source, at the version seen, written in the interface language, the other language translated behind; errors shown under the field and the field stays open; only the study's team on a non-rejected insight, for a fact that still exists and that the person can open; editing a fact still to decide marks it edited (decided) as everywhere else; editing is not a review decision; the fact is the same everywhere so the correction shows in every insight and the study."

## Clarifications

### Session 2026-12-13

Decided from the requester's local test of the behaviour ("c'est bon pour moi", 2026-12-13); each can be revisited at `/speckit-clarify`:

- Q: Is correcting a statement a review decision on the card? → A: No. The card keeps its review state (to review, kept, dismissed); the person still keeps or dismisses it.
- Q: What happens to a fact still to decide in its study when its statement is corrected? → A: As with every edit of a fact today, it becomes **edited**, a decided fact.
- Q: In which language is the correction written? → A: The person's interface language; the other language is translated behind, as when a fact is edited in its study.
- Q: Does the correction stay in this insight? → A: No: it is the fact itself that changes, in its study and in every insight that holds it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fix the wording of a fact without leaving the review (Priority: P1)

A person reviews the facts of an insight card by card. On a card, the fact's statement is almost right but not quite (a word too strong, a detail missing). They click the statement: it turns into a field holding the current text. They correct it and save (Ctrl/Cmd+Enter, or by clicking elsewhere); the card shows the new statement and the review goes on where it was. Escape leaves the text as it was.

**Why this priority**: the review is where a person reads each fact closely; leaving it to edit the fact in its study breaks the flow and loses the place. This is the whole request.

**Independent Test**: In Fact review, click the statement of a card, change one word, press Ctrl/Cmd+Enter; the card shows the new statement, it is still to review, and the same fact shows the new statement in its study and in the insight's Content.

**Acceptance Scenarios**:

1. **Given** a card of a fact the person can change, **When** they click its statement, **Then** it becomes a field holding the current statement, with a hint on how to save and cancel.
2. **Given** the field, **When** the person changes the text and presses Ctrl/Cmd+Enter or leaves the field, **Then** the fact's statement is saved in their language, the card shows it, and the card's review state is unchanged.
3. **Given** the field, **When** the person presses Escape, **Then** nothing is saved and the statement shows as before.
4. **Given** the field, **When** the person types arrows, Z or drags inside it, **Then** no card is kept, dismissed, undone or changed.
5. **Given** a fact still to decide in its study, **When** its statement is corrected here, **Then** it becomes edited (decided), as an edit in its study does.
6. **Given** a correction holding a participant's name, empty or too long, or a fact changed meanwhile, **When** it is saved, **Then** the field stays open with the reason under it, and nothing is saved.
7. **Given** a person who can only read the project, a rejected insight, a deleted fact, a fact not accepted or from a study the person cannot open, **When** its card shows, **Then** the statement is plain text, not editable.

### Edge Cases

- The person saves without changing anything: nothing is sent.
- The person moves to another card with the field open: the field closes on the next card and the error of the previous card does not follow.
- The other language cannot be translated: the fact shows "Not translated into your language" where the other language is read, as today, and the translation can be retried where it can today.
- Another insight is loading: the statement is not editable until it has loaded.
- A statement not yet translated into the person's language, or a usability fact: plain text, corrected in the study.
- Only spaces added or removed: nothing is sent.
- The field is open and the person moves to another card: a save that fails afterwards shows its reason only on its own card.
- The correction (or the translation that follows it) changes the English statement: as for any change of a linked fact (spec 013 FR-012), every insight holding the fact, this one included, shows **Evidence changed** for it until a person marks the insight **Reviewed**. The card's review state is not touched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: On a Fact review card, a person who can change the project MUST be able to correct the fact's statement in place, when the insight is not rejected and the fact still exists, is accepted or still to decide, belongs to a study the person can open, already has a statement in the person's language (a statement shown from the other language would be saved as theirs), and is not a usability fact (an observation's statement is written in its protocol's language only: it is corrected in its study).
- **FR-002**: The correction MUST be saved as an edit of the fact at the version the person saw, written in the person's interface language; the other language MUST be translated afterwards as for any edit of a fact.
- **FR-003**: Saving MUST be by Ctrl/Cmd+Enter or by leaving the field; Escape MUST cancel and leave the statement unchanged; a statement left unchanged MUST send nothing.
- **FR-004**: The statement MUST keep the rules of a fact's statement: 1 to 200 characters, no participant's name; a refused save, or a fact changed meanwhile, MUST keep the field open with the reason shown under it.
- **FR-005**: Keys typed and pointer moves inside the field MUST NOT keep, dismiss, undo, move between cards or drag the card (spec 041 FR-009).
- **FR-006**: Correcting a statement MUST NOT change the card's review state, the link to the insight, nor the insight's texts or decision; a fact still to decide MUST become edited, as an edit in its study does.
- **FR-007**: After a save, the card, the insight's Content and every view of the fact MUST show the new statement after their refresh.
- **FR-008**: Every text of the feature MUST exist in English and French with the terms of the bilingual glossary (statement: "énoncé"), and the field MUST come from the product's design system, keyboard operable and announced to assistive technologies.

### Key Entities

- **Fact** (Evidence): its statement, in English and French, with its status (to decide, accepted, edited, rejected) and version; this feature changes only its statement and, for a fact still to decide, its status to edited.
- **Insight link** (Synthesis): its review state (to review, kept, dismissed) is not touched.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person corrects a fact's statement from a review card in under 15 seconds, without leaving the review or losing their place.
- **SC-002**: 100% of corrections show the same new statement in the review card, the insight's Content and the fact's study after a refresh.
- **SC-003**: No keep, dismiss or undo is ever triggered by typing in the field.

## Assumptions

- Reuses the edit decision that already exists for a fact of any source, here for interview and survey facts (a usability fact is corrected in its study, FR-001); no new server behaviour, data or migration.
- The translation of the other language is the existing AI step of an edited fact: it already goes through the AI Gateway and is recorded in the usage ledger against the fact's source, and its cost shows where the costs of that source show today. This feature adds no new AI step and no cost display on the card (requester's validated behaviour).
- Only the statement is corrected here; polarity, theme and verbatims are still edited in the fact's study.
