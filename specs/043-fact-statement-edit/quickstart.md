# Quickstart: Correct a fact's statement during the fact review

## Prerequisites

The local stack (`docker compose -p goodresearch up -d --build`) or the dev stack for end-to-end tests (see AGENTS.md), and a project with an insight holding facts.

## Scenarios

1. Insights tab → an insight → **Fact review**. Click the card's statement, change a word, Ctrl/Cmd+Enter: the card shows the new statement, its review state is unchanged; the insight's **Content** and the fact's study show it too.
2. Click the statement, type, press Escape: nothing changes.
3. In the field, press the arrows and Z: no card is kept, dismissed or undone.
4. Write a participant's name in the statement and save: the field stays open with the reason.
5. A fact still to decide: correct it; in its study it is now **Edited**.
6. As a reader, or on a rejected insight: the statement is plain text.

## Automated

`pnpm e2e` (CI): `apps/web/e2e/insights.spec.ts` corrects a statement from a card and checks the card and the review state.
