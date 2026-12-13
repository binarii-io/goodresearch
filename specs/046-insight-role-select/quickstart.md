# Quickstart: Change a linked fact's role in place

1. Start the local stack (`docker compose -f compose.yaml -f compose.dev.yaml up --build`).
2. Open a project's Insights tab, select an insight, choose **Content**.
3. On a linked fact, open the role ("Supports"), choose **Goes against**: the role and the insight counts change.
4. On a validated insight's only supporting fact, choose **Goes against**: refused with a message, still "Supports".
5. As a reader, the role is a plain badge.
6. CI: `apps/web/e2e/insights.spec.ts` covers steps 3 and 4 with axe.
