import { describe, expect, it } from 'vitest'
import { groupsOf, inGroup } from '../domain/groups.ts'
import type { FactNow, Link } from '../domain/insights.ts'

const at = new Date('2026-12-12T10:00:00Z')
const fact = (id: string, participants: string[], studyId = 'st'): FactNow => ({
  id,
  studyId,
  status: 'accepted',
  participants,
  polarity: 'negative',
  theme: { id: 't1', title: 'Theme' },
  statement: { en: id, fr: id },
  version: 1,
})
const link = (factId: string, role: Link['role'] = 'support', state: Link['state'] = 'counted') =>
  ({
    factId,
    role,
    state,
    origin: 'ai',
    snapshot: { version: 1, polarity: 'negative', themeId: 't1', statementEn: factId },
    by: 'ai',
    at,
    review: 'to-review',
    reviewedBy: null,
    reviewedAt: null,
  }) satisfies Link

const facts = new Map(
  [
    fact('f1', ['P01']),
    fact('f2', ['P01', 'P02']),
    fact('f3', ['P03']),
    fact('f4', ['P04']),
    fact('f5', ['P01'], 'other'),
    { ...fact('s1', []), respondents: 40 },
    fact('f6', ['P05']),
  ].map((f) => [f.id, f]),
)
const studies = new Set(['st', 'other'])
const values: Record<string, string> = {
  'st|P01': 'Sales',
  'st|P02': 'Sales',
  'st|P04': 'Support',
  'other|P01': 'Support',
  'st|P05': 'Ops',
}
const valueFor = (studyId: string, code: string) => values[`${studyId}|${code}`] ?? null

describe('groups of an insight (spec 042 US4)', () => {
  it('counts distinct participants per value, for and against, No value last', () => {
    const links = [
      link('f1'),
      link('f2'),
      link('f3'),
      link('f5'),
      link('s1'),
      link('f4', 'counter'),
      link('f6', 'support', 'suggested'),
    ]
    expect(groupsOf(links, facts, studies, valueFor)).toEqual([
      { value: 'Sales', support: 2, counter: 0 },
      { value: 'Support', support: 1, counter: 1 },
      { value: null, support: 1, counter: 0 },
    ])
  })

  it('leaves unlinked links out', () => {
    expect(groupsOf([link('f1', 'support', 'unlinked')], facts, studies, valueFor)).toEqual([])
  })

  it('keeps an insight when a supporting participant has the value', () => {
    const groups = groupsOf([link('f1'), link('f4', 'counter')], facts, studies, valueFor)
    expect(inGroup(groups, 'Sales')).toBe(true)
    expect(inGroup(groups, 'Support')).toBe(false)
    expect(inGroup(groups, null)).toBe(false)
    expect(inGroup(groupsOf([link('f3')], facts, studies, valueFor), null)).toBe(true)
  })
})
