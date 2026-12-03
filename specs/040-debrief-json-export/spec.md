# Feature Specification: Debrief data export (JSON)

**Feature Branch**: `040-debrief-json-export`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Export a research project's debrief data as a static JSON file that an agent can read to build its own slides. Today the project's Debrief tab builds the debrief deck on the fly (typed slides: title, what to remember, context, method, numbers, insights at a glance, one slide per insight with its verbatim, nuances, recommendations, impact × effort matrix, who does what, thanks) and can present it, print it or publish it to Google Slides; there is no way to take the underlying data out of the app. Wanted: an "Export (JSON)" button at the project level (project page header) and one in the Debrief tab, both downloading one self-describing JSON file holding the same data the debrief deck shows (project, studies and method, numbers, key takeaways, insights with their figures, nuances and verbatims, recommendations with impact, effort, priority and evidence, who does what), in structured raw form rather than worded slides, so an agent can lay out slides as it wants. The export follows the same rules as the deck: only what the person may see (studies whose folder they cannot open give nothing; a reader's export masks known names and holds no quote nor owner), only what is validated unless the person chose to include what is still to decide (then marked to validate), the deck's language. The file states its format version, when and from which project it was made, and what was included. Out of scope: importing a JSON back, exporting facts or transcripts beyond what the deck shows, other formats (CSV, PPTX), an API for agents."

## Clarifications

### Session 2026-12-03

Decided by default from the requester's ask (2026-12-03: "a button to get the raw data as JSON an agent can use to make the slides as it likes, the same data as the final slides, static; one button at the research level and one in the Debrief") and specs 015 and 026; each can be revisited at `/speckit-clarify`:

- Q: What is "the research" here? → A: The **project** (the project page), whose Debrief tab builds the deck. The project-level button sits in the project page's header, next to the project's other actions; the Debrief button sits in the Debrief tab's toolbar, next to Present, Print and Google Slides.
- Q: Do the two buttons export different data? → A: **No, the same file.** They differ only in their starting options: the Debrief button starts from the options the tab shows (what is still to decide included or not); the project button starts from "validated only".
- Q: Which language? → A: The deck's content is written in English and French. The person chooses the language when exporting, as when publishing to Google Slides; the default is the language the Debrief shows. The file holds one language and says which.
- Q: Does the file also give the facts behind the insights? → A: **Yes, as an option, ticked by default** (requester, 2026-12-03). Each insight shown gives the facts it rests on and against, counted as its figures are, with their verbatims in full for the team. The project's other facts stay out: a few thousand facts would drown an agent, and only these serve the slides.
- Q: Worded slides or raw data? → A: **Raw data**, grouped by what it is (project, studies, numbers, takeaways, insights, recommendations), not by slide. The file also gives the app's own outline (the deck's sections in order, with the ids each one shows) as a suggestion the agent may follow or ignore.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Export the debrief data from the Debrief tab (Priority: P1)

A researcher has validated the insights and recommendations of a project and wants slides made by an agent of their choice, in their own style. In the Debrief tab, they choose "Export (JSON)", keep or change the language and whether to include what is still to decide, and download one file. They give the file to an agent, which builds a deck holding the same content as the app's debrief: the project and its goal, the studies and how they were run, the numbers, the key takeaways, each insight with its figures, nuances and emblematic verbatim, the recommendations with impact, effort, priority and evidence, and who does what.

**Why this priority**: this is the ask: the deck's content outside the app, for an agent to lay out freely.

**Independent Test**: In a project with validated insights and recommendations, export from the Debrief tab; every insight, recommendation, takeaway, figure and verbatim shown in the Debrief deck is in the file with the same values, and nothing the deck does not show is.

**Acceptance Scenarios**:

1. **Given** a project with validated insights, recommendations and key takeaways, **When** the person exports from the Debrief tab, **Then** a file named after the project and the day is downloaded, holding the same insights, recommendations, takeaways, figures and verbatims as the deck shown, in the same order.
2. **Given** the Debrief tab showing what is still to decide, **When** the person opens the export, **Then** the option is already set to include it; the exported insights and recommendations still to decide are marked "to validate", and the figures count their facts as the deck does.
3. **Given** the person chooses French, **When** they export, **Then** every text of the deck's content is in French and the file says its language is French.
4. **Given** the exported file, **When** an agent reads it without the app, **Then** it finds what the file is, its format version, the project, when it was made, the options used, and a short description of each part, without any other document.

---

### User Story 2 - Export from the project page (Priority: P2)

A person on the project page, in any tab, wants the data without going to the Debrief. They choose "Export (JSON)" in the project's header and get the same file, starting from "validated only".

**Why this priority**: the requester asked for the button at the research level too; it is the same export reached from elsewhere.

**Independent Test**: From the project's Overview tab, export; the file is identical (apart from when it was made) to the one exported from the Debrief tab with the same options.

**Acceptance Scenarios**:

1. **Given** the project page on any tab, **When** the person chooses "Export (JSON)" in the header, **Then** the same export options appear, starting from validated only and the Debrief's language.
2. **Given** the same options, **When** the person exports from the project page and from the Debrief tab, **Then** the two files hold the same data.

---

### User Story 3 - Export as a reader outside the team (Priority: P2)

A reader outside the project's team can open the Debrief. Their export follows the same protection as their deck: known names masked in free text, no quotes, no owner names, and nothing from studies whose folder they cannot open.

**Why this priority**: a file leaves the app and can be passed on; it must never carry more than the screen showed to that person.

**Independent Test**: Export the same project as a team member and as a reader; the reader's file has no verbatim, no owner, and no known name in any text, and studies they cannot open give nothing.

**Acceptance Scenarios**:

1. **Given** a reader outside the team, **When** they export, **Then** the file holds no verbatim and no recommendation owner, known names are masked in every free text, and the AI draft of the key takeaways is never included.
2. **Given** a person who cannot open the folder of one of the project's studies, **When** they export, **Then** that study gives neither facts, verbatims nor counts, and the figures are computed over the studies they can open, as in their deck.

---

### Edge Cases

- Nothing validated yet: the export is still allowed; the file holds the project, its studies and empty lists; its counts of insights and recommendations are 0. With what is still to decide included, it holds that.
- A section the deck leaves out for lack of content (no nuances, no recommendation): the file holds an empty list for it, never a placeholder text such as "None".
- The project changes between opening the export and downloading it: the file holds the data as read when the person chose to download; it states when.
- The key takeaways are only an AI draft: included only when what is still to decide is included and the person is in the team, marked as a draft to validate, as in the deck.
- A very large project (tens of insights and recommendations, dozens of studies): the export still downloads in one file, in the time the Debrief takes to show.
- The export fails (network, access lost meanwhile): the person sees an error message and no partial file is saved.
- A project with a published Google Slides deck: the export is independent of it; publishing and exporting do not change each other.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The project page's header MUST offer an "Export (JSON)" action to every person who can open the project's Debrief.
- **FR-002**: The Debrief tab's toolbar MUST offer the same "Export (JSON)" action.
- **FR-003**: Before downloading, the person MUST be able to choose the language (English or French; default: the language the Debrief shows), whether to include the insights' facts (FR-016) and whether to include what is still to decide (default: as the Debrief tab shows it when started from there, not included when started from the project header).
- **FR-004**: The export MUST download one JSON file named after the project and the day, and MUST NOT change anything in the project (no record, no AI call, no cost).
- **FR-005**: The file MUST hold the same data as the debrief deck built with the same options, in raw form:
  - the project: name, goal, team;
  - each study the person can open: name, type, retained interviews (or sessions, responses), first and last dates, guide themes and number of questions, participants counted and those known only from facts still to decide;
  - the numbers: studies, interviews, participants, themes, period, insights and recommendations counts;
  - the key takeaways: text, whether it is a draft, whether it is to validate;
  - each insight: its number in the deck order, statement, description, theme, status, confidence level, polarity, participants for and against, panel, facts counted, counter-evidence, minority view, and its emblematic verbatim with the participant's label;
  - each recommendation: action, success measure, kind, impact, effort, priority, evidence level, owner (or "to assign"), status, and the insights it rests on;
  - who does what, as the deck lists it.
- **FR-006**: The file MUST NOT hold anything the deck built with the same options does not show, apart from the facts of FR-016: no other facts, no transcripts, no participant identities.
- **FR-007**: Items and figures MUST follow the deck's rules: only what is validated or edited, unless what is still to decide is included; then those items are marked "to validate" and every figure counts their facts too, as in the deck.
- **FR-008**: Every text of the deck's content MUST be in the chosen language, and the file MUST state that language.
- **FR-009**: The file MUST state: what it is, its format version, the project (id and name), when it was made, the language, whether what is still to decide is included, whether the person exported as a reader, and a short description of each of its parts, so an agent can use it without other documentation.
- **FR-010**: The file MUST give the app's deck outline: the sections in the order the deck shows them, each with the ids of the items it shows, as a suggestion an agent may follow.
- **FR-011**: A reader outside the team MUST get the same protection as in their deck: known names masked in every free text, no verbatim, no recommendation owner, no AI draft of the key takeaways.
- **FR-012**: Studies whose folder the person cannot open MUST give neither facts, verbatims nor counts, and figures MUST be computed over the studies they can open.
- **FR-013**: Two exports made with the same options from the same data MUST hold the same content apart from when they were made, whichever button they were started from.
- **FR-014**: If the export fails, the person MUST see an error message in their language, and no file is saved.
- **FR-016**: The person MUST be able to include, for each insight shown, the facts it rests on and against (option ticked by default). They are counted as the insight's figures are: decided ones, and those still to decide when included, marked "to validate"; never a rejected fact nor one of a study the person cannot open. Each gives its statement in the chosen language, its study, its source type, its participant codes, its status and its verbatims in full with known names masked; a reader outside the team gets no verbatims, and neutral participant labels instead of the source's ones.
- **FR-015**: The export action and its options MUST be usable with a keyboard and a screen reader, and worded in English and French.

### Key Entities

- **Debrief export**: one file, one project, one language, one choice of inclusion; holds a header (what it is, format version, project, when, options, part descriptions), the data parts and the outline.
- **Export header**: format version, project id and name, made at, language, includes what is still to decide, reader export, part descriptions.
- **Outline section**: a deck section (title, what to remember, context, method, numbers, insights at a glance, insight, nuances, recommendations, matrix, who does what, thanks) and the ids of the items it shows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For a project with validated content, 100% of the insights, recommendations, takeaways, figures and verbatims shown in the Debrief deck are in the export with the same values, and the export holds no item the deck does not show.
- **SC-002**: A person gets the file in 2 clicks after choosing "Export (JSON)" with default options, from the Debrief tab or the project header.
- **SC-003**: An agent given only the exported file builds a deck covering every section of the app's outline that has content, without asking what a field means.
- **SC-004**: A reader's export holds 0 verbatims, 0 owners and 0 known names in its texts.
- **SC-005**: The export is ready in no more time than the Debrief tab takes to show the same deck.

## Assumptions

- Whoever can open the Debrief can export it; no new right is needed (spec 026 rules apply as in the deck).
- The export reads the deck's data as it is built for the Debrief (spec 015); a change to the deck's content rules changes the export in the same way, and the format version changes when the file's shape changes.
- No AI is used to make the file, so no cost is recorded nor shown.
- The file is downloaded by the person's browser; the app keeps no copy and no history of exports.
- Out of scope: importing a file back, other formats (CSV, PPTX, Markdown), exporting the project's facts beyond those linked to the insights shown, transcripts, a programmatic access for agents, exporting several projects at once.
