# Quickstart: Decide the facts of an interview study card by card

## Prerequisites

Local stack (`docker compose -p goodresearch up -d --build`), an interview study with analysed interviews and facts to decide.

## Scenarios

1. Analysis → **Facts**: Cards is shown, on To decide, "Card 1 / N".
2. Right arrow accepts, Left arrow rejects, Z undoes; the counts of the Analysis follow.
3. Up / Down move between cards, across pages when more than 50.
4. Choose an interview in the filter, switch to **List**: the same filter applies; switch back.
5. Open a verbatim from a card, then come back: same mode and filters.
6. Click the statement, correct it, Ctrl/Cmd+Enter: the fact is Edited.
7. As a reader: cards without decisions.

## Automated

`pnpm e2e` (CI): `apps/web/e2e/analysis-facts.spec.ts`.
