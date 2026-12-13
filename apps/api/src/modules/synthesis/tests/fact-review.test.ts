import { describe, expect, it } from 'vitest'
import type { DecisionContext } from '../domain/decisions.ts'
import {
  dismissLink,
  keepLink,
  newlyKept,
  receiveFact,
  resetLink,
  reviewDone,
  reviewOf,
} from '../domain/fact-review.ts'
import type { FactNow, Insight, Link } from '../domain/insights.ts'

const at = new Date('2026-12-12T10:00:00Z')
const bi = (en: string, fr = en) => ({ en, fr })
const fact = (id: string, over: Partial<FactNow> = {}): FactNow => ({
  id,
  studyId: 'st',
  status: 'accepted',
  participants: ['P01'],
  polarity: 'negative',
  theme: { id: 't1', title: 'Finding data' },
  statement: bi(`Fact ${id}`),
  version: 2,
  ...over,
})
const facts = new Map([
  ['a', fact('a')],
  ['b', fact('b')],
  ['c', fact('c')],
  ['r', fact('r', { status: 'rejected' })],
  ['p', fact('p', { status: 'proposed' })],
  ['x', fact('x', { studyId: 'elsewhere' })],
])
const link = (factId: string, over: Partial<Link> = {}): Link => ({
  factId,
  role: 'support',
  state: 'counted',
  origin: 'ai',
  snapshot: { version: 1, polarity: 'negative', themeId: 't1', statementEn: `Fact ${factId}` },
  by: 'ai',
  at: new Date('2026-12-01T10:00:00Z'),
  review: 'to-review',
  reviewedBy: null,
  reviewedAt: null,
  ...over,
})
const insight = (over: Partial<Insight> = {}): Insight => ({
  id: 'i1',
  projectId: 'pr',
  theme: { key: 'finding data', title: 'Finding data' },
  statement: bi('Teams rebuild reports'),
  description: bi('Why'),
  counterEvidence: bi(''),
  minorityView: bi(''),
  translation: 'done',
  origin: 'ai',
  status: 'proposed',
  runId: 'r1',
  decidedBy: null,
  decidedAt: null,
  version: 3,
  links: [link('a'), link('b')],
  ...over,
})
const ctx: DecisionContext = { facts, studies: new Set(['st']), names: [], by: 'p1', at }
const linkOf = (r: { ok: boolean; value?: Insight }, factId: string) =>
  r.ok ? r.value?.links.find((l) => l.factId === factId) : undefined
const unchanged = (before: Insight, after: Insight) => {
  expect(after.statement).toEqual(before.statement)
  expect(after.description).toEqual(before.description)
  expect(after.status).toBe(before.status)
  expect(after.decidedBy).toBe(before.decidedBy)
}

describe('Fact review of an insight (spec 041, data-model transitions)', () => {
  it('keeps a link to review, with who and when, and a new version (FR-005)', () => {
    const before = insight()
    const r = keepLink(before, 'a', ctx)
    expect(r.ok && r.value.version).toBe(4)
    expect(linkOf(r, 'a')).toMatchObject({
      state: 'counted',
      review: 'kept',
      reviewedBy: 'p1',
      reviewedAt: at,
    })
    expect(linkOf(r, 'b')?.review).toBe('to-review')
    if (r.ok) unchanged(before, r.value)
  })

  it('accepts a suggested link when kept, and keeps a dismissed one again', () => {
    const i = insight({
      links: [link('a', { state: 'suggested' }), link('b', { state: 'unlinked' })],
    })
    expect(linkOf(keepLink(i, 'a', ctx), 'a')).toMatchObject({ state: 'counted', review: 'kept' })
    expect(linkOf(keepLink(i, 'b', ctx), 'b')).toMatchObject({ state: 'counted', review: 'kept' })
  })

  it('dismisses as Unlink does, with who and when (FR-006)', () => {
    const before = insight()
    const r = dismissLink(before, 'a', ctx)
    expect(linkOf(r, 'a')).toMatchObject({ state: 'unlinked', reviewedBy: 'p1', reviewedAt: at })
    if (r.ok) unchanged(before, r.value)
  })

  it('refuses to dismiss the last support of a decided insight, not of a proposed one', () => {
    for (const status of ['validated', 'edited'] as const)
      expect(dismissLink(insight({ status, links: [link('a')] }), 'a', ctx)).toEqual({
        ok: false,
        error: 'INSIGHT_NEEDS_SUPPORT',
      })
    expect(dismissLink(insight({ links: [link('a')] }), 'a', ctx).ok).toBe(true)
  })

  it('resets a kept link to review, and a kept suggestion back to suggested (FR-008)', () => {
    const i = insight({
      links: [link('a', { review: 'kept', reviewedBy: 'p1', reviewedAt: at }), link('b')],
    })
    expect(linkOf(resetLink(i, 'a', undefined, ctx), 'a')).toMatchObject({
      state: 'counted',
      review: 'to-review',
      reviewedBy: null,
      reviewedAt: null,
    })
    expect(linkOf(resetLink(i, 'a', 'suggested', ctx), 'a')).toMatchObject({
      state: 'suggested',
      review: 'to-review',
    })
  })

  it('resets a dismissed link to the state it had, to review', () => {
    const i = insight({ links: [link('a', { state: 'unlinked', reviewedBy: 'p1' }), link('b')] })
    expect(linkOf(resetLink(i, 'a', 'counted', ctx), 'a')).toMatchObject({
      state: 'counted',
      review: 'to-review',
    })
    expect(linkOf(resetLink(i, 'a', 'suggested', ctx), 'a')?.state).toBe('suggested')
  })

  it('refuses a restore on a link still to review, and a dismissed link reset without one', () => {
    expect(resetLink(insight(), 'a', 'counted', ctx)).toEqual({ ok: false, error: 'VALIDATION' })
    const i = insight({ links: [link('a', { state: 'unlinked' })] })
    expect(resetLink(i, 'a', undefined, ctx)).toEqual({ ok: false, error: 'VALIDATION' })
  })

  it('never leaves a decided insight without a counted support on undo (review fix)', () => {
    const kept = { review: 'kept' as const, reviewedBy: 'p1', reviewedAt: at }
    const i = insight({
      status: 'validated',
      links: [link('a', { state: 'unlinked' }), link('b', kept)],
    })
    expect(resetLink(i, 'b', 'suggested', ctx)).toEqual({
      ok: false,
      error: 'INSIGHT_NEEDS_SUPPORT',
    })
    expect(resetLink(i, 'b', undefined, ctx).ok).toBe(true)
  })

  it("only puts back to suggested a run's link, and keeps back only a fact a person may link", () => {
    const kept = { review: 'kept' as const, reviewedBy: 'p1', reviewedAt: at }
    const i = insight({ links: [link('a', { ...kept, origin: 'person' }), link('b')] })
    expect(resetLink(i, 'a', 'suggested', ctx)).toEqual({ ok: false, error: 'VALIDATION' })
    const gone = insight({ links: [link('r', { state: 'unlinked' }), link('b')] })
    expect(keepLink(gone, 'r', ctx)).toEqual({ ok: false, error: 'FACT_NOT_ACCEPTED' })
    expect(resetLink(gone, 'r', 'counted', ctx)).toEqual({
      ok: false,
      error: 'FACT_NOT_ACCEPTED',
    })
  })

  it("leaves a rejected insight's facts read only", () => {
    const i = insight({ status: 'rejected' })
    for (const r of [keepLink(i, 'a', ctx), dismissLink(i, 'a', ctx)])
      expect(r).toEqual({ ok: false, error: 'VALIDATION' })
  })

  it('refuses an unknown fact', () => {
    for (const r of [
      keepLink(insight(), 'zz', ctx),
      dismissLink(insight(), 'zz', ctx),
      resetLink(insight(), 'zz', undefined, ctx),
    ])
      expect(r).toEqual({ ok: false, error: 'LINK_NOT_FOUND' })
  })
})

describe('A fact received from another insight (spec 041 FR-012, FR-013, FR-015)', () => {
  it('links a new fact as support, counted, kept, by the person, with its snapshot', () => {
    const before = insight()
    const r = receiveFact(before, 'c', ctx)
    expect(linkOf(r, 'c')).toMatchObject({
      role: 'support',
      state: 'counted',
      origin: 'person',
      review: 'kept',
      by: 'p1',
      reviewedBy: 'p1',
      snapshot: { version: 2 },
    })
    expect(r.ok && r.value.version).toBe(4)
    if (r.ok) unchanged(before, r.value)
  })

  it('keeps one link and its role when the insight holds the fact already, dismissed or suggested', () => {
    for (const state of ['counted', 'suggested', 'unlinked'] as const) {
      const i = insight({ links: [link('a', { role: 'counter', state })] })
      const r = receiveFact(i, 'a', ctx)
      expect(r.ok && r.value.links.filter((l) => l.factId === 'a')).toHaveLength(1)
      expect(linkOf(r, 'a')).toMatchObject({ role: 'counter', state: 'counted', review: 'kept' })
    }
  })

  it('takes a fact still to decide, refuses a rejected, deleted or outside one', () => {
    expect(receiveFact(insight(), 'p', ctx).ok).toBe(true)
    for (const id of ['r', 'gone', 'x'])
      expect(receiveFact(insight(), id, ctx)).toEqual({ ok: false, error: 'FACT_NOT_ACCEPTED' })
  })
})

describe('Review progress (spec 041 FR-018)', () => {
  it('counts kept, dismissed and to review over every link', () => {
    const links = [
      link('a', { review: 'kept' }),
      link('b'),
      link('c', { state: 'suggested' }),
      link('d', { state: 'unlinked' }),
      link('e', { state: 'unlinked', review: 'kept' }),
    ]
    expect(reviewOf(links)).toEqual({ total: 5, kept: 1, dismissed: 2, toReview: 2 })
  })

  it('is done when nothing is left to review and something was reviewed', () => {
    expect(reviewDone(reviewOf([link('a', { review: 'kept' })]))).toBe(true)
    expect(reviewDone(reviewOf([link('a', { review: 'kept' }), link('b')]))).toBe(false)
    expect(reviewDone(reviewOf([]))).toBe(false)
  })
})

describe('Links a person just kept (spec 047 FR-001, FR-004)', () => {
  const kept = { review: 'kept' as const, reviewedBy: 'p1', reviewedAt: at }
  it('gives the links that became kept: to review, suggested or dismissed before', () => {
    const before = insight({
      links: [link('a'), link('b', { state: 'suggested' }), link('c', { state: 'unlinked' })],
    })
    const after = insight({
      links: [link('a', kept), link('b', kept), link('c', kept)],
    })
    expect(newlyKept(before, after)).toEqual(['a', 'b', 'c'])
  })

  it('gives a link a person added, and every kept link of a new insight', () => {
    const after = insight({ links: [link('a'), link('p', { origin: 'person', ...kept })] })
    expect(newlyKept(insight(), after)).toEqual(['p'])
    expect(newlyKept(null, after)).toEqual(['p'])
  })

  it('gives nothing for a keep made before, a role change, a reset, a dismiss or a decision', () => {
    const before = insight({ links: [link('a', kept), link('b', kept)] })
    const roleChanged = insight({
      links: [link('a', { ...kept, role: 'counter' }), link('b', kept)],
    })
    expect(newlyKept(before, roleChanged)).toEqual([])
    const reset = resetLink(before, 'a', undefined, ctx)
    expect(reset.ok && newlyKept(before, reset.value)).toEqual([])
    const dismissed = dismissLink(before, 'b', ctx)
    expect(dismissed.ok && newlyKept(before, dismissed.value)).toEqual([])
    expect(newlyKept(before, { ...before, status: 'validated' })).toEqual([])
  })

  it('follows keepLink and receiveFact', () => {
    const before = insight()
    const r = keepLink(before, 'a', ctx)
    expect(r.ok && newlyKept(before, r.value)).toEqual(['a'])
    const received = receiveFact(before, 'p', ctx)
    expect(received.ok && newlyKept(before, received.value)).toEqual(['p'])
  })
})
