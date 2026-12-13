import { err, ok, type Result } from '@goodresearch/shared'
import { type DecisionContext, type InsightError, supported, unlinkFact } from './decisions.ts'
import { type Insight, type Link, snapshotOf } from './insights.ts'

/**
 * Spec 041: a person's review of the facts linked to an insight, card by card. A kept link says
 * the fact does say what the insight says; a dismissed one is today's Unlink, so no run links it
 * again (constitution IV). Reviewing never touches the insight's texts nor its decision.
 */

export type ReviewError = InsightError | 'LINK_NOT_FOUND'
export type ReviewProgress = {
  readonly total: number
  readonly kept: number
  readonly dismissed: number
  readonly toReview: number
}

const withLink = (
  i: Insight,
  factId: string,
  change: (l: Link) => Result<Link, ReviewError>,
): Result<Insight, ReviewError> => {
  // A rejected insight's facts are read only (clarification 2026-12-12).
  if (i.status === 'rejected') return err('VALIDATION')
  const current = i.links.find((l) => l.factId === factId)
  if (!current) return err('LINK_NOT_FOUND')
  const next = change(current)
  if (!next.ok) return next
  return ok({
    ...i,
    links: i.links.map((l) => (l.factId === factId ? next.value : l)),
    version: i.version + 1,
  })
}

const keptBy = (c: DecisionContext) =>
  ({ review: 'kept', reviewedBy: c.by, reviewedAt: c.at }) as const

/** FR-005: the fact fits; a suggested or dismissed link becomes counted. */
export const keepLink = (
  i: Insight,
  factId: string,
  c: DecisionContext,
): Result<Insight, ReviewError> =>
  withLink(i, factId, (l) => {
    // A dismissed link comes back only for a fact a person may link (as `linkFact`).
    const fact = c.facts.get(l.factId)
    if (
      l.state === 'unlinked' &&
      (!fact || !c.studies.has(fact.studyId) || fact.status === 'rejected')
    )
      return err('FACT_NOT_ACCEPTED')
    return ok({ ...l, state: 'counted', ...keptBy(c) })
  })

/** FR-006: the fact does not fit: Unlink, with who and when. */
export const dismissLink = (
  i: Insight,
  factId: string,
  c: DecisionContext,
): Result<Insight, ReviewError> => {
  if (i.status === 'rejected') return err('VALIDATION')
  if (!i.links.some((l) => l.factId === factId)) return err('LINK_NOT_FOUND')
  const unlinked = unlinkFact(i, factId, c)
  if (!unlinked.ok) return unlinked
  return ok({
    ...unlinked.value,
    links: unlinked.value.links.map((l) =>
      l.factId === factId ? { ...l, reviewedBy: c.by, reviewedAt: c.at } : l,
    ),
  })
}

/**
 * FR-008, Undo: back to review. A dismissed link, or a kept one that was suggested, gets back the
 * state it had before (`restore`, as the person saw it); a dismissed one needs it. Only a run's
 * link can go back to suggested, and a decided insight keeps a counted support.
 */
export const resetLink = (
  i: Insight,
  factId: string,
  restore: 'counted' | 'suggested' | undefined,
  c: DecisionContext,
): Result<Insight, ReviewError> => {
  const next = withLink(i, factId, (l) => {
    const dismissed = l.state === 'unlinked'
    if (restore !== undefined && !dismissed && l.review !== 'kept') return err('VALIDATION')
    if (dismissed && restore === undefined) return err('VALIDATION')
    if (restore === 'suggested' && l.origin !== 'ai') return err('VALIDATION')
    if (restore === 'counted' && dismissed) {
      const fact = c.facts.get(l.factId)
      if (!fact || !c.studies.has(fact.studyId) || fact.status === 'rejected')
        return err('FACT_NOT_ACCEPTED')
    }
    return ok({
      ...l,
      state: restore ?? l.state,
      review: 'to-review',
      reviewedBy: null,
      reviewedAt: null,
    })
  })
  if (!next.ok) return next
  const decidedOne = next.value.status === 'validated' || next.value.status === 'edited'
  if (decidedOne && !supported(next.value.links, c)) return err('INSIGHT_NEEDS_SUPPORT')
  return next
}

/**
 * FR-012, FR-013, FR-015: the target of a transfer or an addition. A fact of the project not
 * rejected comes as support, counted and kept, by the person; one the insight holds already keeps
 * its single link and its role, counted and kept.
 */
export const receiveFact = (
  i: Insight,
  factId: string,
  c: DecisionContext,
): Result<Insight, ReviewError> => {
  const fact = c.facts.get(factId)
  if (!fact || !c.studies.has(fact.studyId) || fact.status === 'rejected')
    return err('FACT_NOT_ACCEPTED')
  if (i.links.some((l) => l.factId === factId)) return keepLink(i, factId, c)
  const link: Link = {
    factId,
    role: 'support',
    state: 'counted',
    origin: 'person',
    snapshot: snapshotOf(fact),
    by: c.by,
    at: c.at,
    ...keptBy(c),
  }
  return ok({ ...i, links: [...i.links, link], version: i.version + 1 })
}

/** FR-018: where the review of an insight stands. */
export const reviewOf = (links: readonly Link[]): ReviewProgress => {
  let kept = 0
  let dismissed = 0
  let toReview = 0
  for (const l of links) {
    if (l.state === 'unlinked') dismissed++
    else if (l.review === 'kept') kept++
    else toReview++
  }
  return { total: links.length, kept, dismissed, toReview }
}

/** FR-019: nothing left to review, and something reviewed. */
export const reviewDone = (p: ReviewProgress): boolean =>
  p.toReview === 0 && p.kept + p.dismissed > 0

/**
 * Spec 047 FR-001, FR-004: the facts whose link a person just kept, from the insight before and
 * after a command (`null` before: a new insight). A kept link says the fact is correct, so its
 * fact, still to decide, is accepted too; a link kept before, a role change, a reset, a dismissal
 * or a decision of the insight gives none.
 */
export const newlyKept = (before: Insight | null, after: Insight): string[] => {
  const was = new Map((before?.links ?? []).map((l) => [l.factId, l]))
  return after.links
    .filter((l) => l.state === 'counted' && l.review === 'kept')
    .filter((l) => {
      const previous = was.get(l.factId)
      return !(previous?.state === 'counted' && previous.review === 'kept')
    })
    .map((l) => l.factId)
}
