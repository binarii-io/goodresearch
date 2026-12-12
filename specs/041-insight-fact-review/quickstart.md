# Quickstart: validate spec 041

Prerequisites: the local stack (`docker compose -p goodresearch up -d --build`), a project with insights found by a run (some with 10+ facts), a member who can change it and a reader.

1. **Mode switch** — Insights tab, select an insight, switch the pane to *Fact review*: the insight's statement and description show above the first card, "Card 1 / N". Select another insight: it opens in Fact review. Switch back to *Content*: today's pane.
2. **Keyboard review** — Right arrow on 3 cards, Left arrow on 2, *Skip* on 1, `z` once: 3 kept, 1 dismissed; the skipped card comes last. Reload: same counts.
3. **Drag** — drag a card right past the threshold: kept; drag a little and release: it comes back, nothing saved.
4. **Text fields** — in Content, type in the statement field with arrows and `z`: nothing is decided.
5. **Filters** — *Kept*: the kept cards; dismiss one there. *Dismissed*: keep one again.
6. **Transfer** — on a card, *Transfer to an insight*, type `#3` or a theme word, choose: the card leaves; insight #3 now lists the fact as kept. *Add to an insight* on another card: the fact is in both, kept in both.
7. **Create** — *Transfer to an insight* → *Create an insight*: the form opens with the fact as support; save: the new insight holds it, kept; this insight no longer does.
8. **Last support** — on a validated insight with one supporting fact, dismiss it: refused with a message, nothing changes.
9. **Progress** — the list shows `reviewed / total` per insight and the header the project total; *To review* and *Done* filter the list; a rejected insight is left out.
10. **Reader** — as a reader: cards and counts, no actions, no verbatims.
11. **Run** — run *Find insights* again: kept links stay kept, dismissed facts are not linked again.
12. **Cost** — the project's AI cost is unchanged after the review.

Automated: `pnpm exec vitest run --project api:unit` (domain + use cases), `api:int` (migration, store round trip), Playwright `apps/web/e2e/insight-fact-review.spec.ts` — run on srv-dev or CI, not on the MacBook.
