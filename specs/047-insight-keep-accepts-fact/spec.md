# Feature Specification: Keeping a fact in an insight accepts the fact

**Feature Branch**: `047-insight-keep-accepts-fact`

**Created**: 2026-12-13

**Status**: Implemented

**Input**: User description: "Keeping a fact in an insight's Fact review (spec 041) also accepts the fact itself when it is still to decide: keeping means a person confirmed the fact says what the insight says, so the fact is correct. The same applies to every path that makes a link "kept" by a person (Keep on the review card, a fact transferred or added to another insight by a person, which comes kept). A fact already accepted or edited keeps its status. One-time backfill in the database: every fact currently linked to an insight with a review "kept" and still to decide (proposed) becomes accepted."

## Clarifications

### Session 2026-12-13

Decided by default from the requester's request; can be revisited at `/speckit-clarify`:

- Q: Which actions accept the fact? → A: Every action by which a person makes a link kept: Keep on the review card, a fact transferred or added to another insight, a fact linked by hand to an insight, an insight written by a person with its facts, a suggestion accepted. Changing a role (spec 046) or validating an insight does not keep a link, so it accepts nothing.
- Q: Which facts change? → A: Only facts still to decide become accepted. Accepted and edited facts keep their status. A rejected fact keeps its rejection: it is a person's explicit decision on the fact, and the review never overrides it.
- Q: Who decided the accepted fact? → A: The person who kept it, at that time, as if they had accepted it in the study.
- Q: Does undoing the keep reopen the fact? → A: No: the fact stays accepted; it is reopened in its study as any accepted fact.
- Q: What does the backfill take? → A: Every link reviewed "kept" today, whatever the insight's status, whose fact is still to decide: the fact becomes accepted, decided by the person who kept it, at the time they kept it (the earliest keep, among keepers who may decide in the study, when several insights keep it), with the rules of its decision path (an interview fact needs a verbatim in use and its people known).
- Q (review): A link kept in a rejected insight? → A: It accepts nothing: a rejected insight's facts are read only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keeping a fact accepts it (Priority: P1)

A person reviews an insight's facts card by card. A fact is still to decide in its study. They read it, it says what the insight says, they press **Keep**. The fact is now kept in this insight and accepted in its study: they do not have to go back to the study to accept it.

**Why this priority**: it is the request; keeping a fact already says it is correct, and deciding it twice was felt as a useless step.

**Independent Test**: On an insight linked to a fact to decide, keep the fact on its card: the card shows kept, and in the study's Facts the fact shows accepted, decided by that person.

**Acceptance Scenarios**:

1. **Given** a fact to decide linked to an insight, **When** a person keeps it on its review card, **Then** the link is kept and the fact is accepted, decided by that person at that time.
2. **Given** a fact accepted or edited, **When** a person keeps it, **Then** the fact's status, statement and decision stay as they were.
3. **Given** a rejected fact, **When** a person keeps its link, **Then** the fact stays rejected.
4. **Given** a fact to decide, **When** a person transfers it or adds it to another insight, links it by hand, writes an insight with it, or accepts a suggestion with it, **Then** the fact is accepted too.
5. **Given** a kept fact that was accepted by its keep, **When** the person undoes the keep, **Then** the link goes back to review and the fact stays accepted.
6. **Given** a person who keeps a fact from a study they cannot open (no folder access), **When** they keep it, **Then** the link is kept as today and the fact is left as it is.
7. **Given** the keep is refused (insight changed meanwhile, rejected insight), **When** the error shows, **Then** the fact is left as it is.

### User Story 2 - Facts already kept are accepted (Priority: P1)

Before this change, people kept facts that stayed to decide in their study. After the update, every fact kept in an insight and still to decide is accepted, as if it had been accepted when it was kept.

**Why this priority**: without it, existing projects keep showing kept facts as to decide, and the rule holds only for new keeps.

**Independent Test**: In a database with a fact to decide kept in an insight, a fact to decide only to review in an insight, and a rejected fact kept in an insight, apply the update: only the first is accepted, decided by the person who kept it at the time they kept it.

**Acceptance Scenarios**:

1. **Given** a fact to decide kept in one or more insights, **When** the update is applied, **Then** it is accepted, decided by the person of its earliest keep, at that time.
2. **Given** facts accepted, edited or rejected, or facts to decide whose links are only to review or dismissed, **When** the update is applied, **Then** they are unchanged.
3. **Given** the update was applied, **When** it is applied again, **Then** nothing changes.

### Edge Cases

- The same fact in two insights: keeping it in one accepts it; its link in the other stays to review.
- A fact accepted by a keep changes the insights that read only decided facts: it now counts in every insight and recommendation that reads accepted facts, as an accepted fact always did.
- A usability task fact whose figures change goes back to decide as today, even if it was accepted by a keep.
- The insight is saved but accepting the fact fails: the keep stays, the fact stays to decide, and the person can still accept it in the study (no error lost: it is logged).
- Survey and usability facts follow the same rule (one lifecycle, spec 039).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a person makes an insight's link kept (Keep, transfer, add, link by hand, insight written by a person, suggestion accepted), its fact MUST become accepted if it is to decide, decided by that person at that time.
- **FR-002**: A fact accepted, edited or rejected MUST NOT change when its link is kept.
- **FR-003**: A fact of a study the person cannot open MUST NOT change.
- **FR-004**: Undoing a keep, dismissing a fact, changing its role or deciding the insight MUST NOT change the fact's status.
- **FR-005**: The fact MUST be accepted only once the insight is saved; a refused keep changes nothing.
- **FR-006**: The screens showing the fact (review card, insight pane, study Facts, project Facts panel) MUST show it accepted after the keep, without reload of the page.
- **FR-007**: A one-time update MUST accept every fact to decide that a link of any insight holds kept, decided by the person of its earliest keep at that time, and change nothing else; applied twice, it MUST change nothing the second time.
- **FR-008**: The fact review's help text MUST say that keeping a fact to decide also accepts it, in English and French.

### Key Entities

- **Fact** (Evidence): its status goes from to decide to accepted, with who and when, as an acceptance in the study.
- **Insight ↔ fact link** (Synthesis): its review "kept", with who and when; unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the update, 0 facts are both kept in an insight and to decide in their study.
- **SC-002**: Keeping a fact to decide takes one action, instead of a keep in the insight plus an acceptance in the study.
- **SC-003**: 0 facts accepted, edited or rejected change status through a keep or the update.

## Assumptions

- Accepting a fact already exists in its study with its rules; the keep reuses it.
- The person who can change the project can decide its studies' facts (a project and its studies belong to one team), within the studies they can open.
- The update runs with the application's next migration; it calls no AI and costs nothing.
