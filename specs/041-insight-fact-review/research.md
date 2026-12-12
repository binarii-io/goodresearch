# Research: Review the facts of an insight, card by card (spec 041)

## R1 — Where the review state lives

- **Decision**: on the link, in `synthesis_insight_facts`: a `review` column (`to-review | kept`, default `to-review`) with `reviewed_by` and `reviewed_at`. A dismissal is today's `unlinked` state (who and when also written in `reviewed_by`/`reviewed_at`).
- **Rationale**: the link is already where the role, the state and the snapshot of a fact for one insight live, inside the Insight aggregate; a kept/dismissed decision is a decision on that link. "Dismiss = Unlink" (spec Clarifications) means no third review value is needed: `unlinked` already guarantees no run links the fact again (constitution IV).
- **Alternatives**: a separate `insight_fact_reviews` table (a second write per decision and a join for every read, for no extra rule); reusing the link's `by`/`at` (they say who linked the fact; overwriting them loses that).
- **Migration**: every existing row gets `to-review` (FR-002), whatever its origin. No backfill of `reviewed_by`.

## R2 — Which links start kept

- **Decision**: links written by a run (`origin: ai`, `counted` or `suggested`) start `to-review`. A link a person makes (Link from Content, New insight, transfer, addition) starts `kept`, with that person and time.
- **Rationale**: spec assumption "a person chose it". `personLink` in `domain/decisions.ts` is the one place where a person's link is built.

## R3 — A run must not undo a person's review

- **Finding**: `mergeInsights` (domain/insights.ts) replaces the AI links of an insight still `proposed` with the run's new AI links; it keeps only `origin: person` and `unlinked` links. An AI link a person **kept** would be dropped and come back `to-review` (or vanish).
- **Decision**: a kept link is kept by a run as a person's link is (`origin === 'person' || state === 'unlinked' || review === 'kept'`). Test-first in `insights.test.ts`.
- **Also**: `reviewed()` (Reviewed, Evidence changed) and `markReviewed` spread the link, so `review` follows; `markReviewed` letting go of a deleted or not-accepted fact sets `unlinked`: it then counts as dismissed, which matches the spec's "reviewed" (a person saw it).

## R4 — Commands

- **Decision**: one review command per link, `POST …/insights/:insightId/facts/:factId/review` with `decision: keep | dismiss | reset`:
  - `keep`: `review = kept`; a `suggested` link becomes `counted` (spec Clarifications).
  - `dismiss`: today's `unlinkFact` (same guard: a validated or edited insight keeps one supporting fact, `INSIGHT_NEEDS_SUPPORT`) plus `reviewed_by/at`.
  - `reset` (Undo, FR-008): back to `to-review`; an `unlinked` or `kept` link gets back the state given in `restore` (`counted | suggested`, the state the browser saw before the decision: undoing a keep of a suggested link puts it back suggested). Refused (`VALIDATION`) for `restore` on a link still to review.
- **Rationale**: one aggregate, one version check (FR-022), returns `Result`. The existing `DELETE …/facts/:factId` (Unlink) stays for Content.
- **Alternative**: three routes (keep, dismiss, reset); more surface for one decision.

## R5 — Transfer and addition across two insights

- **Decision**: `POST …/insights/:insightId/facts/:factId/move` with `{ version, to, keepHere }`. The use case, in this order:
  1. checks the source insight (project, version) and that the target is another insight of the project;
  2. **links the fact in the target** (`receiveFact`: a new link `support`, `counted`, `kept`, by the person; an existing link, even `unlinked` or `suggested`, becomes `counted` and `kept` with its role kept), saved against the target's current version, retried up to 3 times on a stale version (links never touch texts, spec US2-7);
  3. then **in the source**: `keep` (addition) or `dismiss` (transfer), against the version the person saw.
  It answers `{ version, target: { id, version }, here: 'done' | 'changed' | 'needs-support' }`.
- **Rationale**: constitution II — one transaction changes one aggregate: two saves, ordered so the fact is never lost from both (FR-017: the target holds it before the source lets it go). A failure at step 3 is told to the person; the target link stays (it is a person's link, harmless).
- **Alternatives**: one transaction over two insights (breaks the aggregate rule); a domain event (no event bus between two writes of the same module, IX).
- **Facts still to decide**: `receiveFact` uses `acceptedFact` as `linkFact` does: a fact of the project not rejected; a rejected or deleted fact cannot be moved (`FACT_NOT_ACCEPTED`), the card then offers Dismiss only.

## R6 — Create an insight from a card

- **Decision**: reuse `NewInsightDialog` with an optional `initialSupport` fact id. Its create command already links the fact as a person's link (kept, R2). For a transfer, the web then sends `dismiss` on the source with the version it saw; a failure is told (FR-017).
- **Rationale**: no new command; the dialog already has the theme, texts, translation and fact choice.

## R7 — Reads and performance (FR-025, "load only what is shown")

- **Overview**: `overview` already loads every insight of the project with all its links (confidence, polarity and support need them). The review counts per insight and the project totals are computed from those same links: no extra query, no extra row. The new filter `review=to-review|done` applies with the others. Each card gets `number`: its position in the project's insights in the tab's order (theme, then creation), computed before filters so `#3` stays `#3` whatever is shown.
- **Detail**: `detail` adds, per link, `review` and the **verbatims** of the insight's facts, read with the existing port `sources.verbatims(factIds)` for this insight's facts only, and only for a person who can change the project and a study they can open (same rule as the deck, spec 026: a reader gets no quote).
- **Already holds the fact** (US2-4): the detail gives each link `alsoIn`, the project's other insights holding the fact, read by one SQL select on the links of this insight's facts (no insight loaded).
- **Target list**: the move dialog reads the overview without filters (already cached by the tab when no filter is set), filtered in the browser by number, theme and words: tens of insights.

## R8 — Card interaction without a new dependency

- **Decision**: drag and swipe with Pointer Events on the card (`setPointerCapture`, a horizontal threshold of 120 px or a fast flick decides; under it the card goes back); `prefers-reduced-motion` turns the motion off. Keyboard: `ArrowRight` keep, `ArrowLeft` dismiss, `z` undo, listened on the pane and ignored when the target is an input, textarea, select, contenteditable, or inside a dialog or menu (FR-009). An `aria-live="polite"` region says each outcome.
- **Rationale**: IX — no gesture library for one card; the buttons stay the accessible path (WCAG 2.2 2.5.7 dragging movements has a single-pointer alternative).

## R9 — Words (glossary)

| English | Français | Note |
|---|---|---|
| Content | Contenu | Mode of the insight pane |
| Fact review | Revue des faits | Mode of the insight pane |
| Keep | Garder | The fact fits the insight |
| Dismiss | Écarter | The fact leaves the insight (Unlink) |
| Skip | Passer | Decide later |
| Undo | Annuler | |
| To review / Kept / Dismissed | À revoir / Gardés / Écartés | Card and list filters |
| Done | Terminés | Insights with nothing left to review |
| Transfer to an insight | Transférer vers un insight | |
| Add to an insight | Ajouter à un insight | |
