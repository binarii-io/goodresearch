# Quickstart: Keeping a fact in an insight accepts the fact

Checks and suites run on srv-dev (`~/work/bench.sh`), not on the MacBook.

## Automated

- `pnpm exec vitest run --project api:unit` — `newlyKept` and the insight commands call the port only for newly kept links.
- `pnpm test` (`api:int`) — migration 0067: a proposed fact kept → accepted by its earliest keeper; proposed only to review, rejected kept, accepted kept → unchanged; observation and task facts follow their rules; a second run changes nothing.
- `pnpm test` (`api:int`, `facts.component.test.ts`) — through the API: a person links a fact to decide to an insight, the study's fact board shows it accepted.

## Manual

1. In a project with an insight linked to a fact to decide, open the insight's Fact review, press Keep.
2. Open the study's Facts (or the project's Facts panel): the fact is accepted, decided by you.
3. Undo the keep: the fact stays accepted.
4. Keep a rejected fact's link (Evidence changed): the fact stays rejected.
5. After deploying, a fact kept before this version shows accepted.
