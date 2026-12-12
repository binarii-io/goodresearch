# Quickstart: Person properties (spec 042)

1. `docker compose -p goodresearch up -d --build` (applies migration 0066).
2. In an interview study, Preparation → Interview schedule → **Add a property** → type "Department" → **Create “Department”**: a column appears.
3. Give two people "Sales" (the second gets "Sales" proposed after "sa"; typing "sales" saves "Sales"). **Download (CSV)**: a Department column.
4. In another study, **Add a property** → type "dep": "Department" is first, "Already exists · Used by 1 study"; pick it. Type "department " and confirm in a third study: no second property.
5. Fieldwork → open a session linked to a planned interview: its interviewee shows "Sales".
6. Insights tab of the project → **Break down by** → Department: cards show "Sales 2 · No value 1"; filter Sales.
7. Sign in as a member outside the team: no value, no breakdown.

Tests: `pnpm exec vitest run --project api:unit` (domain, use cases); `api:int` and `pnpm e2e` on srv-dev or CI.
