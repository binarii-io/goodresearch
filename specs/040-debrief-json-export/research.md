# Research: Debrief data export (JSON)

## R1. Where the export is built

- **Decision**: On the server, from the deck's content. `buildDeck` is split into `deckContent(input)` and the slide layout; `exportOf(content, meta)` builds the export from the same content.
- **Rationale**:
  - the deck already applies every rule (access, masking, shown statuses, figures with what is still to decide, ordering, quote choice), so one content step guarantees the export equals the deck (SC-001, FR-013);
  - the slides lose what an agent needs: ids, recommendation → insight links and description texts are cut into pages.
- **Alternatives**:
  - *Build the JSON in the browser from `DebriefView.slides`*: loses ids and links, and repeats paging that an agent must undo. Rejected.
  - *A second builder reading `DeckInput` directly*: two copies of the filtering and ordering rules would drift. Rejected.

## R2. Transport

- **Decision**: `GET /api/projects/:projectId/debrief/export?language=en|fr&withProposed=true|false`, typed JSON (`DebriefExport`). The browser saves the answer as a file (Blob and an `a[download]` link) under a name it builds (`<project-slug>-debrief-<YYYY-MM-DD>.json`).
- **Rationale**:
  - one read with no side effect, typed in OpenAPI like every route, through the generated client;
  - the file name needs the person's day, known in the browser.
- **Alternatives**: a `Content-Disposition: attachment` answer opened by navigation. It bypasses the client and its auth handling, and an error would leave a bad page instead of a message (FR-014). Rejected.

## R3. Language

- **Decision**: The person chooses the language in the dialog. The default is the Debrief's language (`DebriefView.language`) when started from the tab, and the interface's locale when started from the header (the same source: the person's language). Texts are worded like the deck: one language, falling back to the other when empty.
- **Rationale**: the same choice as publishing to Google Slides (spec 015).

## R4. Shape of the file

- **Decision**:
  - a header: `format`, `version`, `madeAt`, `language`, `withProposed`, `reader`, `project`, and `about`, a short English description of each part, the format's documentation;
  - the parts: `studies`, `numbers`, `takeaways`, `insights`, `recommendations`, `nextSteps`;
  - `outline`, the deck's sections in order.
  - Items are referenced by their **number** in the deck (insight 3, recommendation 2): the numbers the slides show. Ids are kept too, for an agent that links back to the app.
- **Rationale**:
  - grouped by nature, so an agent lays out freely;
  - numbers match what a person sees in the app's deck;
  - the outline lets an agent reproduce the app's order if it wishes (FR-010).
- **Descriptions language**: English. They describe the format (like field names), not the project's content, which is in the chosen language.

## R5. Recommendation → insight links

- **Decision**: `DeckInput.recommendations[].insights` holds the ids of the counted linked insights (`links` with `state === 'counted'`). The export gives the numbers of those shown in the deck.
- **Rationale**: the evidence level is already computed from those links; an agent can then cite "based on insights 1 and 4". Hidden (not shown) insights are not referenced (FR-006).

## R6. Readers and closed studies

- **Decision**: Nothing new. `readDeck` already removes closed studies, gives readers no verbatims and no draft, masks free text and blanks owners. The export adds `reader: true` so an agent knows quotes and owners are withheld, not missing.

## R7. Outline

- **Decision**: Built from the slides `buildDeck` produces for the same content. Consecutive pages of a section merge into one section. Each section lists the numbers of the insights and recommendations it shows.
- **Rationale**: it follows the deck's own rules (sections left out when empty, at-a-glance groups) without restating them.
