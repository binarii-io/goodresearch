# Quickstart: Debrief data export

## Prerequisites

The dev stack is running (`docker compose -f compose.yaml -f compose.dev.yaml up --build`). Use a project with validated insights and recommendations, and a key takeaways text.

## Scenarios

1. **Debrief tab**:
   1. Open the project, then Debrief, then "Export (JSON)", and keep the defaults. The file `<project>-debrief-<today>.json` downloads.
   2. Compare it with the deck: every insight (statement, figures, quote), recommendation (impact, effort, priority, evidence, owner) and the takeaways match, in the deck's order.
   3. `format`, `version`, `language`, `withProposed`, `reader`, `about` and `outline` are present.
2. **What is still to decide**: tick "Show what is still to decide" in the Debrief, then export. The option is pre-ticked. Items still to decide have `toValidate: true`, and the figures equal the deck's.
3. **Language**: export in French. Every content text is French, and `language` is `"fr"`.
4. **Project header**: from the Overview tab, "Export (JSON)" starts unticked. With the same options, the file equals the Debrief's apart from `madeAt`.
5. **Reader**: sign in as a reader outside the team. Their export has `reader: true`, every `quote` is null, every `owner` is null, and no known name appears.

## Automated checks

- `pnpm exec vitest run --project api:unit`: tests `deck-export.test.ts`, `deck.test.ts` and `debrief-use-cases.test.ts`.
- `pnpm e2e -- debrief-export.spec.ts`, on srv-dev or in CI.
