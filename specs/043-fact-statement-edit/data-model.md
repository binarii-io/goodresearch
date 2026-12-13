# Data Model: Correct a fact's statement during the fact review

No new entity, field or migration.

| Entity | Context | What this feature reads | What it changes |
|---|---|---|---|
| Fact | Evidence | `statement` (en, fr), `status`, `version`, through the insight link | `statement` in the person's language (the other translated behind); `status` `proposed` → `edited`, `accepted` → `edited`; `version` + 1 |
| Insight link | Synthesis | `fact` (accepted, to-decide, deleted, not-accepted, outside), `version`, `statement` | nothing: its review state (to review, kept, dismissed) and role stay |
| Insight | Synthesis | `status` (rejected → read only) | nothing |

Validation (server-side, unchanged): statement 1–200 characters after trimming, no participant's name, version equal to the one seen.
