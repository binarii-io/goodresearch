# Feature Specification: Person properties, to classify the people of a study

**Feature Branch**: `042-person-properties`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Free, user-defined properties to classify the people of a study (e.g. department, job, seniority), with a shared catalogue so people reuse existing properties instead of creating duplicates. On the people to interview (and other people of a study, such as test participants), the person chooses which property to add and names it freely. When adding a property, the properties that already exist in the app are shown, searchable, so an existing one is picked rather than a near-identical one; the values already used are proposed too. Each person of the study has a value for each property of the study, shown in the schedule (columns), in the person's edit dialog and in the CSV download. The values must let research results be broken down by these groups (for example how many participants of each department support an insight). Names and values are user content: they stay with the team that owns the study like the schedule, never sent to an AI provider. Both languages, product design system, context map vocabulary. No AI call. Reads load only what the screen shows."

## Clarifications

### Session 2026-12-12

Asked to the requester (2026-12-12):

- Q: What does the person choose freely when adding a property: its name only, or also the kind of value (text, list, number, date)? → A: **The name only.** A value is a short text; the values already entered for that property are proposed so the same group is written the same way.
- Q: Where do the existing properties shown to avoid duplicates come from? → A: **The whole app**: property names are shared by every member of the workspace. The **values** stay with the team that owns the study, like the schedule (reserved content).
- Q: Which people get properties, and how far does this feature go? → A: **The people of the interview schedule and the participants of the sessions (test sessions included), and the insights can be broken down and filtered by these groups.**

- Q: Are the participant's properties shown with a fact, and exported? → A: **Yes** (requester, 2026-12-12: "on the facts in the insight validation, can we add the properties? They must be in the fact exports"). The fact review card (spec 041) shows the values of the fact's participant for the properties of their study; the debrief JSON export (spec 040) gives them with each linked fact.

Decided by default from the request and the existing specs (each can be revisited at `/speckit-clarify`):

- Q: Who is "a person of a study"? → A: An interviewee of the study, known by their name as the app already knows them for pseudonyms (once case, accents and spaces are ignored): the person to interview of a planned interview and the interviewee of a session with the same name are one person, with one set of values. A planned interview and its linked session already share who (spec 009), so they share the values; two sessions of the same participant too.
- Q: How does the app tell a duplicate from a new property? → A: Two names that are the same once case, accents, spaces and punctuation are ignored are the same property: the app uses the existing one, it never creates the second. Close names (one or two letters apart, or one name starting with the other, e.g. "Dept" and "Department") are shown first, as "Already exists", but creating a new one stays possible.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a property to a study, reusing what exists (Priority: P1)

In the interview schedule of a study, a researcher adds a property to classify the people, say "Department". As they type, the app lists the properties that already exist in the app, the closest first, with how many studies use each; they pick "Department" that another study created, rather than creating "Dept". The property becomes a column of the schedule. They can also create a property whose name does not exist yet, remove a property from the study, and reorder the study's properties.

**Why this priority**: Without a property on the study there is nothing to fill in; the shared list is the heart of the request ("show the other properties that already exist so identical ones are not created").

**Independent Test**: In a study's schedule, add "Department" (new), then in another study start typing "dep": "Department" is proposed first; pick it; type "department " and confirm: no second property is created.

**Acceptance Scenarios**:

1. **Given** a study's schedule, **When** a member opens **Add a property** and types, **Then** the existing properties of the app whose names are close are listed first ("Already exists", number of studies using each), then the others, searchable.
2. **Given** the property "Department" exists, **When** a member types "département" or "DEPARTMENT" and confirms, **Then** the study gets the existing "Department"; no new property is created.
3. **Given** a name that matches nothing, **When** the member confirms it, **Then** a new property with that name is created in the app and added to the study.
4. **Given** a study with properties, **When** a member removes one from the study, **Then** after confirming, it leaves this study with its values in this study; the property stays in the app for the other studies.
5. **Given** a study with several properties, **When** a member moves one, **Then** the columns, the dialog and the CSV follow the new order.

---

### User Story 2 - Give each person a value, reusing the values already used (Priority: P1)

For each person of the schedule, the researcher sets a value for each property of the study: in the person's edit dialog (one field per property) or straight in the schedule's cell. While typing, the values already used for that property in the team's studies are proposed, the most used first, so "Sales" is not written "sales" or "Sale". The values show in the schedule's columns and in the CSV download.

**Why this priority**: Values are what classifies the people; with US1, the schedule can be classified and exported.

**Independent Test**: Give "Sales" to one person; on a second person, type "sa": "Sales" is proposed; type "sales" and confirm: the value saved is "Sales". Download the CSV: a "Department" column holds the values.

**Acceptance Scenarios**:

1. **Given** a property on the study, **When** a member edits a person, **Then** the dialog has one field per property of the study, in the study's order, empty for a value not set.
2. **Given** the value "Sales" was used for "Department" in a study of the team, **When** a member types "sa" for another person, **Then** "Sales" is proposed with how many people have it.
3. **Given** "Sales" exists for "Department", **When** a member enters "sales" or "Sales " for that property, **Then** "Sales" is saved, written as it exists.
4. **Given** a person with values, **When** the schedule is shown or downloaded as CSV, **Then** each property is a column after the existing ones, with the person's value or empty.
5. **Given** a value cleared, **When** saved, **Then** the person has no value for that property.

---

### User Story 3 - Classify the participants of the sessions (Priority: P2)

In Fieldwork, the participant of a session (the interviewee, shown as Participant on a test session) gets the same properties as the people of the schedule: the values of the planned interview linked to the session are its values, and a session without a planned interview (a test session, or an interview not in the schedule) gets its values set in the session's dialog. Usability test studies have no schedule: their properties are added from their sessions.

**Why this priority**: Results come from sessions; their participants must be classified for US4 to count them. It builds on US1 and US2.

**Independent Test**: Link a session to a planned interview with "Department: Sales": the session's participant shows "Sales". On a usability test session, add "Job" and set "Designer" from the session's dialog.

**Acceptance Scenarios**:

1. **Given** a session linked to a planned interview with values, **When** the session's dialog is open, **Then** its participant shows the same values; changing one there changes it in the schedule, and the other way round.
2. **Given** a session without a planned interview, **When** a member sets its participant's values, **Then** they are saved for that participant of that session.
3. **Given** a usability test study, **When** a member adds a property from a session, **Then** the same shared list of existing properties is offered (US1) and the property is added to the study.
4. **Given** a session with two interviewees, **When** its dialog is open, **Then** each interviewee has their own values.
5. **Given** a person renamed in the schedule, **Then** their values follow the new name (and the linked session's interviewee, renamed with it).

---

### User Story 4 - Break the insights down by group (Priority: P2)

In the Insights tab, the researcher chooses a property of the project's studies ("Department"); each insight then shows how many participants of each value support it and how many contradict it (e.g. "Sales 4 · Support 2 · No value 1"), and the list can be filtered by a value ("insights supported by at least one participant of Sales"). The counts are of participants, not facts, and include only what an insight already counts.

**Why this priority**: The reason for classifying people is to read the results by group; it needs US2 or US3 first.

**Independent Test**: In a project whose participants have "Department" values, choose "Department" in the Insights tab: an insight supported by facts of three participants (two Sales, one without value) shows "Sales 2 · No value 1"; filter by "Sales": only insights with a Sales participant stay.

**Acceptance Scenarios**:

1. **Given** the Insights tab, **When** the member opens **Break down by**, **Then** the properties used by the project's studies are offered, with "None" by default.
2. **Given** "Department" is chosen, **When** the list shows, **Then** each insight shows its supporting participants per value (and against, when it has counter facts), "No value" for participants without one, most participants first.
3. **Given** "Department" is chosen, **When** the member filters by "Sales", **Then** only insights with at least one counted supporting participant whose value is "Sales" stay, and the totals of the list follow the filter.
4. **Given** survey facts in an insight, **Then** they are not counted in the breakdown (respondents have no properties) and the breakdown says so.
5. **Given** a reader outside the team that owns the studies, **Then** no breakdown or filter by property is offered (the values are reserved content).

---

### User Story 5 - See and export a fact's participant properties (Priority: P2)

While reviewing the facts of an insight card by card (spec 041), the researcher sees under the participant the values of their properties ("Department: Sales · Job: Designer"), to judge whether the fact fits the insight for that group. The debrief JSON export (spec 040), with its facts, gives for each linked fact the property values of each of its participants, so an agent or a spreadsheet can break the evidence down by group.

**Why this priority**: Reading and exporting the evidence by group is why people are classified; it builds on US2 or US3.

**Independent Test**: Give "Sales" to P01's person; open an insight's Fact review on a fact of P01: "Department: Sales" shows. Export the debrief with facts: the fact gives `properties: { "P01": { "Department": "Sales" } }`.

**Acceptance Scenarios**:

1. **Given** a fact of a participant with values, **When** its card shows in Fact review, **Then** the values of the properties of their study show under the participant, in the study's order; none when they have none.
2. **Given** a reader outside the team, **Then** no property value shows on the card.
3. **Given** the debrief JSON export with facts, **Then** each linked fact gives, per participant code, the values of their properties by property name; none for a survey fact; none in a reader's export.

---

### Edge Cases

- Two members create the same new property at the same moment: one property exists in the end; the second gets the first one.
- A property no study uses any more stays in the list of the app (with "0 studies") so its name keeps being reused; an admin can delete it (gone from the list, only when no study uses it).
- An admin renames a property: the new name shows in every study using it; a rename to a name that exists (once folded) is refused, naming the existing one.
- A value used by nobody any more is no longer proposed.
- Values differing only by case, accents or spaces are one value: the first written stays; values differing otherwise ("Sale" vs "Sales") are separate, with the close one proposed first.
- Removing a property from a study deletes its values in this study only, after a confirmation saying how many people have one.
- A planned interview removed from the schedule takes its values with it; a linked session keeps a copy of them.
- A study moved to another team: its values follow the study.
- A project whose studies have no property: **Break down by** is not offered.
- Several projects use a study: each project's Insights tab offers the properties of its own studies.
- A participant is a person of one study (as the insights already count them): the same name in two studies is two participants, each with the values of their study.
- An interviewee of a session not in the schedule who is renamed starts with no value under the new name (the values stay under the old name, back if the name comes back).
- Limits: at most 20 properties per study, 500 in the app; a name of 1 to 60 characters, a value of 1 to 120 characters.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST keep one shared list of **person properties** for the whole workspace: a name (1–60 characters), who created it and when. Any member can add one; names that are the same once case, accents, spaces and punctuation are ignored MUST be one property.
- **FR-002**: A study MUST hold an ordered list of the properties it uses (at most 20). Members who can change the study MUST be able to add, remove (with confirmation stating how many people have a value) and reorder them.
- **FR-003**: Adding a property MUST show the app's properties, searchable, names close to what is typed first (folded equal, then one or two letters apart or one starting with the other), each with the number of studies using it. Confirming a name equal once folded MUST use the existing property; a new name MUST create one.
- **FR-004**: Each person of a study (an interviewee of the study, known by their name once case, accents and spaces are ignored: a planned interview's person to interview or a session's interviewee) MUST be able to hold one value (1–120 characters) per property of the study; clearing a value removes it. Renaming the person to interview of a planned interview MUST give their values to the new name; the old name keeps them, for the facts already analysed under it.
- **FR-005**: Typing a value MUST propose the values already used for that property in the studies of the team that owns the study, most used first, with how many people have each. A value equal once folded to an existing value of that property in the team MUST be saved written as the existing one.
- **FR-006**: The schedule MUST show one column per property of the study after its current columns; the person's dialog MUST show one field per property; the CSV download MUST add one column per property, in the study's order.
- **FR-007**: A session's interviewee and a planned interview's person to interview with the same name MUST show and change the same values (one person).
- **FR-008**: The session's dialog in Fieldwork (interview and test sessions) MUST show and edit the values of each interviewee and allow adding a property to the study with the same shared list (FR-003).
- **FR-009**: The Insights tab MUST offer **Break down by** among the properties used by the project's studies ("None" by default). When chosen, each insight MUST show its counted supporting participants per value, and counted contradicting participants per value when there are any, with "No value" for participants without one.
- **FR-010**: The Insights tab MUST allow filtering the insights by a value of the chosen property: an insight stays when at least one counted supporting participant has that value; the list's totals MUST follow the filter.
- **FR-011**: The breakdown MUST count distinct participants as the insight already counts them (a participant of a study), only from facts the insight already counts (not suggested or unlinked links, not survey facts).
- **FR-012**: Property values MUST be **reserved content**: visible and editable only by the team that owns the study and admins; outside the team, no value, no value suggestion and no breakdown or filter by property is shown. Property names are visible to every member.
- **FR-013**: Admins MUST be able to rename a property (refused when the folded name exists) and delete one no study uses.
- **FR-014**: Property names and values MUST never be sent to an AI provider, including the assistant (which may receive only counts of properties per study).
- **FR-015**: Every change (property added, removed, reordered, renamed; value set or cleared) MUST record who and when. A change of a study's list of properties made on a stale list MUST be refused ("changed meanwhile"); a value is one cell of its own: the last saved stands.
- **FR-017**: The Fact review card (spec 041) MUST show the property values of the fact's participant for the properties of their study, in the study's order, for the team only.
- **FR-018**: The debrief JSON export (spec 040), with its facts, MUST give each linked fact the property values of each of its participants (by participant code, then property name); none for survey facts and none in a reader's export. The export's format version goes to 2.
- **FR-016**: Every screen string MUST exist in English and French, from the product's design system.

### Key Entities

- **Person property**: a named way to classify people, shared by the workspace: name, created by and when. Used by 0..n studies.
- **Study property**: the use of a person property by a study, at a position in the study's order.
- **Property value**: the value of one property for one person of a study (an interviewee, by name): text, set by and when. Reserved content of the team that owns the study.
- **Breakdown** (computed, never stored): for one insight and one property, the counted participants per value, for and against.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A researcher adds an existing property to a study and fills it for 10 people in under 3 minutes, with no value typed in full twice.
- **SC-002**: Entering an existing property name or value in another case, with or without accents or extra spaces, never creates a second property or value (0 duplicates in acceptance tests).
- **SC-003**: The schedule's CSV holds every property of the study as a column, with 100% of the values shown on screen.
- **SC-004**: With a breakdown chosen, the participant counts of an insight add up to its counted supporting participants (respondents apart), for every insight of the acceptance projects.
- **SC-005**: Outside the owning team, no property value appears in any screen or response (checked in acceptance tests for the schedule, sessions and insights).

## Assumptions

- "Classify" means groups written as text: no number, date or fixed list of choices (requester, 2026-12-12); a list emerges from the values reused.
- Survey respondents are anonymous and get no property; the fixed **Role** field of the schedule stays as it is (a study may also add a "Role" property; nothing is migrated).
- Breaking down recommendations, the deck or the debrief's figures by group, and merging two existing properties, are later work; the debrief JSON export carries the values with each fact (FR-018), the deck shows none.
- The assistant gets no property name or value; the deck and published documents show none. The debrief JSON export is a file the person downloads: it holds the values (FR-018), as it holds the quotes.
- The schedule exists only in interview studies (spec 006); usability test studies classify their participants from their sessions.
