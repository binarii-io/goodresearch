# Feature Specification: Sort the interview schedule by person to interview

**Feature Branch**: `045-schedule-name-sort`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Sort the interview schedule by the person to interview, alphabetically. In a study's Preparation, the interview schedule lists the planned interviews by date (then creation). The requester (2026-12-13) wants to sort the people to interview alphabetically. The column header "Person to interview" becomes a sort control: date order (default) → A to Z → Z to A → back to date order; accents and case ignored, in the interface language's alphabetical order; the order shown also applies to the CSV download; per visit."

## Clarifications

### Session 2026-12-13

Decided by default from the requester's request; can be revisited at `/speckit-clarify`:

- Q: What is the order when nothing is chosen? → A: Today's order: by date and time (interviews without a date last), then by the order they were planned.
- Q: How does a person choose the order? → A: The "Person to interview" column header: one press sorts A to Z, the next Z to A, the next goes back to the date order.
- Q: Does the download follow the order shown? → A: Yes, the CSV lists the interviews in the order on screen.
- Q: Is the order kept? → A: For the visit of the page only; it is not saved and not shared.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find a person in the schedule by name (Priority: P1)

A person preparing a study opens its interview schedule: the interviews are by date. They press the **Person to interview** header: the schedule lists the people to interview from A to Z. Pressing again lists them from Z to A; once more, back to the date order. The header shows which order applies.

**Why this priority**: with many planned interviews, finding someone, or checking a name is not planned twice, is slow in date order. It is the whole request.

**Independent Test**: In a schedule with "Émile", "anna" and "Bruno" planned in that date order, press the header: the order is anna, Bruno, Émile; press again: Émile, Bruno, anna; press again: Émile, anna, Bruno (date order).

**Acceptance Scenarios**:

1. **Given** a schedule, **When** it opens, **Then** the interviews are in date order and the header says no name order applies.
2. **Given** date order, **When** the person presses the header, **Then** the interviews are sorted by person to interview from A to Z, accents and case ignored, in the interface language's alphabetical order, and the header says "A to Z".
3. **Given** A to Z, **When** the person presses the header, **Then** the order is Z to A; **When** they press again, **Then** the date order comes back.
4. **Given** a name order, **When** the person downloads the schedule (CSV), **Then** the file lists the interviews in that order.
5. **Given** a name order, **When** an interview is planned, edited or removed, **Then** the schedule keeps the chosen order.
6. **Given** the keyboard only, **When** the person tabs to the header and presses Enter or Space, **Then** the order changes, and the order applied is announced to assistive technologies.

### Edge Cases

- Two people with the same name: they keep the date order between them.
- Names with numbers ("P2", "P10"): numbers in a name compare as numbers (P2 before P10).
- An empty schedule: no header, nothing to sort.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The interview schedule MUST open in today's order: by date and time, interviews without a date last, then in the order they were planned.
- **FR-002**: The "Person to interview" column header MUST let a person cycle the order: A to Z, Z to A, back to date order.
- **FR-003**: Sorting by name MUST ignore accents and case, follow the interface language's alphabetical order, compare numbers in names as numbers, and keep the date order between equal names.
- **FR-004**: The header MUST show and announce the order applied (none, A to Z, Z to A), and be operable by keyboard.
- **FR-005**: The CSV download MUST list the interviews in the order shown.
- **FR-006**: The chosen order MUST stay while the person stays on the page (planning, editing, removing interviews) and MUST NOT be saved or shared.
- **FR-007**: Every text MUST exist in English and French; the control MUST come from the design system.

### Key Entities

- **Planned interview** (Research): person to interview, role, interviewers, date and time, status, notes; no change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person finds a given name in a 50-row schedule in under 10 seconds.
- **SC-002**: 100% of downloads list the interviews in the order shown on screen.

## Assumptions

- The whole schedule is already shown on one page, so sorting it changes no reading.
- Only the person to interview is sortable here; other columns keep their place (a later request may add them).
