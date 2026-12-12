# Feature Specification: Review the facts of an insight, card by card

**Feature Branch**: `041-insight-fact-review`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Insight fact review: review, one by one, whether each fact linked to an insight really supports what the insight says, and move facts between insights. The right pane of the Insights tab switches between the insight's Content (today's reading, editing and decision) and a new Fact review: one fact card at a time (role, participant, statement, verbatims and their source) to keep (it fits), dismiss (it does not fit: it leaves the insight), skip, or undo; keyboard (Right keeps, Left dismisses, Z undoes) and drag or swipe; filters To review / All / Kept / Dismissed with counts and "Card n / N". From a card, add the fact to another insight (it stays here too) or transfer it (it leaves this one), choosing the target in a searchable list of the project's insights, or creating a new insight from that fact. Progress shows in the insight list (reviewed of linked, kept, dismissed per insight; project total; filter All / To review / Done) and in the pane's header. Review decisions are saved per link (who, when), shared with the project's members; a dismissed fact is unlinked as today's Unlink; every existing and new link starts to review. A proof of concept exists but its look is not the product's: product design system, both languages, context map vocabulary. No AI call. Reads load only what the screen shows."

## Clarifications

### Session 2026-12-12

Decided by default from the requester's request and proof of concept (2026-12-12: "the current proposals are great", "validate or not whether a fact matches what the insight says, Tinder style", "also transfer it to another insight", "switch the right pane from editing the insight's content") and spec 013; each can be revisited at `/speckit-clarify`:

- Q: What does "dismiss" do to the link? → A: The same as today's **Unlink** (or **Dismiss** of a suggested link): the fact leaves the insight and no later run links it again. The Dismissed filter lists these facts, so a dismissal stays visible and can be undone.
- Q: What does "keep" do to a suggested link (added by a run to a decided insight)? → A: It accepts it: the link becomes counted and kept in one step.
- Q: Does keeping or dismissing facts change the insight's decision? → A: No. Validating or rejecting the insight stays in Content; the review only says which facts stand behind it. An insight stays "proposed" while its facts are reviewed.
- Q: Is a fact transferred or added to another insight still to review there? → A: No: a person chose it for that insight, so it is **kept** there, as support.
- Q: What does "skip" save? → A: Nothing: the card goes to the end of the cards to review for this visit and stays "to review".
- Q: What can "undo" take back? → A: The keep and dismiss decisions taken in this visit, most recent first, one at a time. A transfer or an addition is undone from the insight that received the fact (dismissing it there, keeping it back here).
- Q: Does a kept fact go back to review when the fact changes in its study? → A: No: it stays kept, and its card shows "Evidence changed" as today, until a person marks the insight **Reviewed**.
- Q: How does a person move between cards? → A: **Previous / Next** (requester, 2026-12-12, in place of a Skip button), Up and Down arrows, and a strip of every fact's number in the colour of its review (to review, kept, dismissed), the current one marked; a click opens that fact. Keep is a heart and Dismiss a cross, in light outlined round buttons.
- Q: How are rejected insights counted? → A: They are left out of the progress totals and of the To review and Done filters; their facts can still be read in Fact review, without actions.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Check the facts of an insight one card at a time (Priority: P1)

A person opens an insight and switches its pane to **Fact review**. One card shows one linked fact: whether it supports the insight or goes against it, the participant, the fact's statement and its evidence (the verbatims of an interview with their source, the figure or quotes of a survey, the observation of a usability session). Next to the card, the insight's statement and description stay in sight. The person reads and decides: **Keep** (the fact does say what the insight says) or **Dismiss** (it does not: it leaves the insight). The next card comes. **Skip** leaves a card for later; **Undo** takes back the last decision. The keyboard does it all (Right arrow keeps, Left arrow dismisses, Z undoes), and on a touch screen or with a mouse the card can be dragged right to keep or left to dismiss.

**Why this priority**: the AI's insights are good, but a finding is only as solid as the facts behind it; today a person has to read a long list of links and unlink one by one. A fast, focused check of each fact is the core of the request.

**Independent Test**: Open an insight with 10 linked facts, switch to Fact review, keep 6 with the Right arrow, dismiss 3 with the Left arrow, skip 1, undo the last dismissal; the counts read 6 kept, 2 dismissed, 2 to review; reload the page: the same counts and cards come back, and the 2 dismissed facts are no longer counted in the insight.

**Acceptance Scenarios**:

1. **Given** an insight with linked facts, **When** the person switches its pane to Fact review, **Then** the first fact still to review shows as a card with its role, participant, statement and evidence, and the pane says "Card 1 / N".
2. **Given** a card, **When** the person keeps it (button, Right arrow or drag right), **Then** the fact is saved as kept, with who and when, and the next card to review shows.
3. **Given** a card, **When** the person dismisses it (button, Left arrow or drag left), **Then** the fact leaves the insight as with Unlink, the insight's counts change, and the next card shows.
4. **Given** a decision just taken, **When** the person undoes it (button or Z), **Then** the fact is back as it was before that decision (to review, linked with its role) and its card shows again.
5. **Given** a card, **When** the person skips it, **Then** it goes to the end of the cards to review, nothing is saved, and the next card shows.
6. **Given** the last card to review is decided, **When** no card is left to review, **Then** the pane says the insight's facts are all reviewed, with the counts kept and dismissed, and offers to go to the next insight still to review.
7. **Given** a suggested link (added by a run to a decided insight), **When** the person keeps it, **Then** it is accepted and kept; **When** they dismiss it, **Then** it is dismissed as today.
8. **Given** a fact still to decide in its study, **When** its card shows, **Then** it says so and offers to accept or reject the fact, as the linked facts list does today.
9. **Given** a person who can only read the project, **When** they open Fact review, **Then** they see the cards and the counts, without any decision.

---

### User Story 2 - Move a fact to the insight it belongs to (Priority: P1)

On a card, the person sees the fact belongs elsewhere. **Transfer to an insight** opens a list of the project's other insights, searchable by number, theme or words, each with its number, theme, polarity and statement; choosing one moves the fact: it leaves this insight and is kept, as support, in the chosen one. **Add to an insight** does the same but the fact also stays (and is kept) in this insight. From the same list, **Create an insight** opens the new insight form with this fact as its support (and, for a transfer, takes the fact out of this insight once the new insight is saved).

**Why this priority**: a fact that does not fit one insight often fits another; dismissing it would lose evidence. Moving it in the same gesture keeps the evidence and saves a round trip.

**Independent Test**: In an insight, transfer one card to insight #3 and add another card to insight #5; insight #3 now counts the first fact (kept), this insight no longer does; insight #5 and this insight both count the second fact.

**Acceptance Scenarios**:

1. **Given** a card, **When** the person chooses Transfer and picks insight #3, **Then** the fact leaves this insight, is kept as support in #3, and the next card shows here.
2. **Given** a card, **When** the person chooses Add and picks insight #5, **Then** the fact stays in this insight, now kept, and is kept as support in #5.
3. **Given** the list of target insights, **When** the person types a number, a theme or words, **Then** the list shows only the insights that match; the current insight is never in the list.
4. **Given** a target insight that already holds this fact, **When** it shows in the list, **Then** it says so; choosing it keeps the fact there (and, for a transfer, still takes it out of this insight).
5. **Given** a target insight the fact was dismissed from by a person, **When** the person transfers or adds the fact to it, **Then** the fact is linked there again, because a person chose it.
6. **Given** the list, **When** the person chooses Create an insight, **Then** the new insight form opens with this fact as its support; once saved, the fact is kept in it and, for a transfer, taken out of this insight.
7. **Given** the target insight changed meanwhile, **When** the transfer is saved, **Then** it still links the fact (links do not touch the insight's texts); if the source insight changed meanwhile, the person is told and the cards are refreshed.

---

### User Story 3 - See where the review stands across the project (Priority: P2)

The insight list shows, on each insight, how many of its facts were reviewed out of how many are linked (for example 12 / 48), with how many were kept and dismissed. The list's header shows the project's total (facts reviewed of facts linked, insights fully reviewed of insights). The list can be filtered **All**, **To review** (at least one fact to review) and **Done** (none left), on top of today's filters. The pane's header shows the insight's own summary (kept, dismissed). Within Fact review, the cards can be filtered **To review**, **All**, **Kept**, **Dismissed**, each with its count.

**Why this priority**: the check is done over many insights and several sittings, often by several people; without progress they cannot tell what is left. The review itself (US1) already works without it.

**Independent Test**: In a project of 5 insights, review all the facts of 2 of them and half of a third; the header reads "2 of 5 insights reviewed", each insight shows its own count, the To review filter lists 3 insights and the Done filter 2; another member opening the project sees the same.

**Acceptance Scenarios**:

1. **Given** insights with facts reviewed or not, **When** the person opens the Insights tab, **Then** each insight shows reviewed of linked, kept and dismissed, and the header shows the project's totals.
2. **Given** the To review filter, **When** it is chosen, **Then** only insights with at least one fact to review show; **Given** Done, only those with none left.
3. **Given** the card filters, **When** the person chooses Kept or Dismissed, **Then** the cards decided that way show, and each can be changed (a kept fact dismissed, a dismissed fact kept again).
4. **Given** a decision taken by another member, **When** the person opens or refreshes the tab, **Then** the counts include it.
5. **Given** a rejected insight, **When** the totals are counted, **Then** it is left out of them and out of the To review and Done filters.

---

### User Story 4 - Switch between the insight's content and its fact review (Priority: P2)

The right pane of the Insights tab has a switch at its top between **Content** (today's pane: read, edit and translate the insight's texts, validate or reject it, change a fact's role, link facts) and **Fact review**. The choice stays while the person moves from insight to insight, so a person reviewing goes from one insight's cards to the next without switching again.

**Why this priority**: it is the entry point of US1, but it is a small change of the pane; Content stays as it is.

**Independent Test**: Switch to Fact review, select another insight in the list: its cards show directly; switch back to Content: today's pane shows, unchanged.

**Acceptance Scenarios**:

1. **Given** the Insights tab, **When** the person selects an insight with facts to review, **Then** its pane opens on Fact review; **Given** one whose facts are all reviewed, **Then** it opens on Content.
2. **Given** Fact review, **When** the person switches to Content and edits the insight's statement, **Then** the edit is saved as today, and switching back shows the cards where they were.
3. **Given** a person typing in a field, **When** they press an arrow key or Z, **Then** the text field gets the key and no fact is decided.

### Edge Cases

- **An insight with no linked fact**: Fact review says there is no fact to review and offers to link facts from Content.
- **A fact deleted, rejected or outside the project**: its card shows the state as the linked facts list does today ("This fact was deleted", "From a study you cannot open") and can still be dismissed.
- **Two people review the same insight**: each decision is saved against the version seen; when the insight changed meanwhile, the person is told, the cards are refreshed, and their decision is not lost silently.
- **Many linked facts** (100 or more): the cards come one at a time; the pane loads only the shown insight's facts, and the counts come without loading other insights' facts.
- **A fact linked twice through a transfer to an insight that holds it already**: the target keeps one link; the fact is never counted twice in one insight.
- **A fact whose study is reserved to another team**: the card shows what the person may see (no verbatim outside an anonymised study, masked names), as everywhere else.
- **A dismissed fact a run would propose again**: no run links it again to that insight, as with Unlink today.
- **Undo after leaving the insight**: the undo list belongs to the visit of one insight; another insight starts with nothing to undo; a decision can still be changed from the Kept or Dismissed filter.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The right pane of the Insights tab MUST offer a switch between **Content** (today's pane, unchanged) and **Fact review**. An insight MUST open on Fact review while it has facts to review (and stay there until the person leaves it), on Content once they are all reviewed or when it is rejected; a mode the person chooses for an insight MUST stay for that insight during the visit (requester, 2026-12-12).
- **FR-002**: Every link of an insight to a fact that is not dismissed MUST have a review state, **to review** or **kept**; existing links and links added by a run MUST start to review. Dismissed facts are the links a person removed (today's Unlink).
- **FR-003**: Fact review MUST show one fact at a time as a card with: its role (supports, goes against), whether it is suggested, its participant (or respondents for a survey fact), its statement in the person's language, its evidence as the linked facts list shows it today (verbatims and source, survey figure or quotes, usability observation), and its state in its study when not accepted.
- **FR-004**: Fact review MUST keep the insight's statement and description in sight above the card.
- **FR-005**: A person who can change the project MUST be able to **keep** a card (button, Right arrow, drag or swipe right): the link becomes kept, with who and when; a suggested link MUST become counted and kept.
- **FR-006**: A person who can change the project MUST be able to **dismiss** a card (button, Left arrow, drag or swipe left): the link MUST be removed exactly as today's Unlink (or Dismiss of a suggested link), recorded with who and when, and no later run may link that fact to that insight again.
- **FR-007**: **Skip** MUST move the card to the end of the cards to review for the visit, without saving anything.
- **FR-008**: **Undo** (button or Z) MUST take back the keep and dismiss decisions of the visit of the current insight, most recent first: a kept link goes back to review, a dismissed link is linked again with its role and goes back to review.
- **FR-009**: Keyboard shortcuts MUST not act while the focus is in a text field, a dialog or a menu; every action MUST also be reachable by a visible button, and the result of each decision MUST be announced to assistive technologies.
- **FR-010**: The cards MUST be filterable **To review**, **All**, **Kept**, **Dismissed**, each with its count, with the position "Card n / N" in the filter shown; a kept card MUST be dismissable and a dismissed card keepable again from these filters.
- **FR-011**: Cards to review MUST come in a stable order: supporting facts first, then facts going against, each grouped by participant, as the linked facts list orders them.
- **FR-012**: From a card, a person who can change the project MUST be able to **transfer** the fact to another insight of the project: it MUST be kept as support in the chosen insight and removed from the current one as with a dismissal, so that no run links it again here.
- **FR-013**: From a card, a person who can change the project MUST be able to **add** the fact to another insight: it MUST be kept as support in the chosen insight and kept in the current one.
- **FR-014**: The target of a transfer or an addition MUST be chosen in a list of the project's insights other than the current one, rejected ones included and marked, showing each insight's number, theme, polarity and statement, searchable by number, theme and words, saying which ones already hold the fact.
- **FR-015**: Linking a fact to a target that already holds it MUST keep a single link and make it kept; linking it to a target it was dismissed from MUST link it again, as a person's choice.
- **FR-016**: From the target list, **Create an insight** MUST open the new insight form with the fact as its support; on save the fact MUST be kept in the new insight and, for a transfer, removed from the current one.
- **FR-017**: When a transfer links the fact in the target but cannot remove it from the current insight (it changed meanwhile), the person MUST be told what was done and what was not, and the cards MUST be refreshed; the fact MUST never be lost from both insights.
- **FR-018**: Each insight of the list MUST show its facts reviewed (kept or dismissed by a person) out of its facts linked or dismissed, with the counts kept and dismissed; the list's header MUST show the project's facts reviewed of facts, and its insights fully reviewed of insights; rejected insights MUST be left out of these totals.
- **FR-019**: The insight list MUST be filterable **All**, **To review** (at least one fact to review) and **Done** (no fact to review, at least one reviewed), together with today's filters; rejected insights MUST show only under All.
- **FR-020**: The pane's header MUST show the insight's number, theme, how many participants support it, and its review summary (kept, dismissed).
- **FR-021**: When no card is left to review, the pane MUST say so with the insight's counts and offer to open the next insight of the list with facts to review.
- **FR-022**: Each decision MUST be refused when the insight changed since the person saw it; the person MUST be told and the cards refreshed.
- **FR-023**: Review decisions MUST be visible to every person who can open the project, after a refresh; people who can only read MUST see the cards and counts without any action.
- **FR-024**: Keeping, dismissing, transferring or adding a fact MUST NOT change the insight's texts nor its decision (proposed, validated, edited, rejected); a dismissal changes its counted facts, confidence and polarity as Unlink does today.
- **FR-025**: The feature MUST make no AI call; the counts of the list and of the header MUST come from the links the list already reads (no extra row loaded, research R7), and the pane MUST load only the facts of the insight shown.
- **FR-026**: Every text of the feature MUST exist in English and French, with the terms of the bilingual glossary, and every piece of interface MUST come from the product's design system; the proof of concept's look is not to be copied.

### Key Entities

- **Insight** (Synthesis, spec 013): a project-level finding over facts, with its links; unchanged except for the review state of its links.
- **Link of an insight to a fact**: role (support, counter), state (counted, suggested, unlinked = dismissed), origin, snapshot; gains a **review**: to review or kept, with who kept or dismissed it and when.
- **Fact review**: the person's check of each link of one insight, card by card; its progress is the count of links kept or dismissed over the insight's links.
- **Transfer / addition**: one person's gesture that links a fact, kept, to a target insight, and for a transfer removes it from the source insight.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A person reviews the 48 facts of an insight in under 5 minutes using only the keyboard, without opening any other screen.
- **SC-002**: A fact that does not fit is moved to the right insight in at most 3 actions from its card (Transfer, search, choose).
- **SC-003**: 100% of keep, dismiss and transfer decisions are still there after a reload and are seen by another member of the project.
- **SC-004**: A dismissed fact is linked again to its insight by no later run (checked by a run after a dismissal).
- **SC-005**: The project's review progress is readable at a glance: the header and every insight of the list give reviewed of linked without opening an insight.
- **SC-006**: The Insights tab opens as fast with review counts as without them on a project of 25 insights and 500 links.
- **SC-007**: The feature adds no AI cost: the project's AI costs are the same before and after a full review.

## Assumptions

- The Content mode is today's insight pane; its features (edit, translate, decide, link facts, change a role, Reviewed) are unchanged. The proof of concept's layout ideas (insight summary above the card, round keep and dismiss buttons, keyboard hints) are taken; its colours, fonts and components are not.
- "Keep" and "Dismiss" are the words of the review (« Garder », « Écarter »), so they are not confused with validating or rejecting the insight (« Valider », « Rejeter ») nor with accepting or rejecting a fact in its study.
- Changing a fact's role (supports, goes against) stays in Content and in the card's actions as today's "Move to against / Move to support"; it does not change the review state.
- A transfer or an addition always links the fact as support in the target; the person changes its role there if needed.
- Linking a fact by hand from Content (today's Link) gives a kept link, as a transfer does.
- The undo list belongs to the visit; it is not shared nor kept after a reload.
- No new permission: who can change the project's insights can review their facts.
