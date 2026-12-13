# Contract: Synthesis source port

No HTTP or OpenAPI change: the keep, move, link and suggestion endpoints keep their requests and responses.

```ts
// apps/api/src/modules/synthesis/application/ports.ts — SynthesisSources
/**
 * Spec 047: accept, as this person, the facts still to decide among these ids; the others, and
 * the facts of studies the person cannot decide, are left as they are. Never rejects.
 */
acceptKeptFacts(accountId: string, factIds: readonly string[]): Promise<void>
```

Called by Synthesis after a saved person command, with `newlyKept(before, after)`; not called when the list is empty.
