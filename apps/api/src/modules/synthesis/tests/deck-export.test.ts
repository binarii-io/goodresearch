import { DebriefExport } from '@goodresearch/contracts'
import { describe, expect, it } from 'vitest'
import { buildDeck, type DeckInput, type Slide } from '../domain/deck.ts'
import { exportOf } from '../domain/deck-export.ts'

const bi = (en: string, fr = `${en} (fr)`) => ({ en, fr })
const insight = (id: string, over: Partial<DeckInput['insights'][number]> = {}) => ({
  id,
  status: 'validated' as const,
  theme: { key: 'finding data', title: 'Finding data' },
  statement: bi(`Insight ${id}`),
  description: bi('What we heard.'),
  level: 'high' as const,
  polarity: 'negative' as const,
  support: 5,
  counter: 1,
  panel: 8,
  facts: 7,
  counterEvidence: bi('None'),
  minorityView: bi('None'),
  verbatims: [],
  ...over,
})
const rec = (id: string, over: Partial<DeckInput['recommendations'][number]> = {}) => ({
  id,
  status: 'validated' as const,
  action: bi(`Do ${id}`),
  successMeasure: bi('Less time lost'),
  kind: 'build' as const,
  impact: 'high' as const,
  effort: 'low' as const,
  priority: 5,
  owner: 'Data team',
  evidence: 'high' as const,
  ...over,
})
const study = {
  id: 's1',
  name: 'Interviews',
  type: 'interviews',
  interviews: 6,
  first: '2026-10-01',
  last: '2026-10-20',
  themes: ['Finding data', 'Sharing'],
  questions: 12,
  participants: 6,
  toValidate: 2,
}
const input = (over: Partial<DeckInput> = {}): DeckInput => ({
  language: 'en',
  withProposed: false,
  names: ['Sam Example'],
  project: { name: 'Finding data', goal: 'How teams find their data', team: 'Research' },
  studies: [study],
  takeaways: { text: bi('Teams lose time. A catalogue helps.'), toValidate: 0 },
  insights: [
    insight('low', { level: 'low', polarity: 'positive' }),
    insight('high', {
      counterEvidence: bi('One team has a list.'),
      verbatims: [
        {
          participant: 'P01',
          text: 'Sam Example keeps a list of where each team stores its data, nobody else does.',
        },
      ],
    }),
    insight('todo', { status: 'proposed', level: 'medium' }),
  ],
  recommendations: [
    rec('r1', { insights: ['high', 'todo', 'gone'] }),
    rec('r2', { status: 'proposed', owner: null, insights: ['low'] }),
  ],
  ...over,
})
const meta = { projectId: 'p1', madeAt: new Date('2026-12-03T10:00:00Z'), reader: false }

describe('exportOf (spec 040)', () => {
  it('holds the deck items in the deck order and numbers, worded in its language', () => {
    const data = input()
    const out = exportOf(data, meta)
    const slides = buildDeck(data)
    const deckInsights = slides.filter(
      (s): s is Extract<Slide, { kind: 'insight' }> => s.kind === 'insight',
    )
    expect(out.insights.map((i) => [i.number, i.statement])).toEqual(
      deckInsights.map((s) => [s.number, s.statement]),
    )
    expect(out.insights.map((i) => i.id)).toEqual(['high', 'low'])
    expect(out.insights[0]?.quote?.text).toContain('[…]')
    expect(out.insights[0]?.counterEvidence).toBe('One team has a list.')
    expect(out.insights[0]?.minorityView).toBeNull()
    expect(out.insights[1]?.group).toBe('works')
    expect(out.recommendations.map((r) => r.id)).toEqual(['r1'])
    expect(exportOf(input({ language: 'fr' }), meta).insights[0]?.statement).toBe(
      'Insight high (fr)',
    )
  })

  it('states what it is, its version, project, language and options', () => {
    const out = exportOf(input({ language: 'fr' }), { ...meta, reader: true })
    expect(out).toMatchObject({
      format: 'goodresearch.debrief-export',
      version: 2,
      madeAt: '2026-12-03T10:00:00.000Z',
      language: 'fr',
      withProposed: false,
      reader: true,
      project: { id: 'p1', name: 'Finding data', goal: 'How teams find their data' },
    })
    for (const part of ['studies', 'numbers', 'takeaways', 'insights', 'recommendations'])
      expect(out.about[part]).toBeTruthy()
  })

  it('includes what is still to decide only when asked, marked to validate, with its people', () => {
    const decided = exportOf(input(), meta)
    expect(decided.numbers).toMatchObject({ participants: 6, participantsToValidate: 0 })
    expect(decided.studies[0]?.participantsToValidate).toBe(0)
    const all = exportOf(input({ withProposed: true }), meta)
    expect(all.withProposed).toBe(true)
    expect(all.insights.find((i) => i.id === 'todo')).toMatchObject({
      toValidate: true,
      status: 'proposed',
    })
    expect(all.recommendations.find((r) => r.id === 'r2')?.toValidate).toBe(true)
    expect(all.numbers).toMatchObject({
      participants: 8,
      participantsToValidate: 2,
      insights: 3,
      recommendations: 2,
    })
  })

  it('links a recommendation to the numbers of the shown insights it rests on', () => {
    const out = exportOf(input(), meta)
    expect(out.recommendations[0]?.insights).toEqual([1])
    const all = exportOf(input({ withProposed: true }), meta)
    const todo = all.insights.find((i) => i.id === 'todo')?.number
    expect(all.recommendations.find((r) => r.id === 'r1')?.insights).toEqual([1, todo])
  })

  it('lists who does what: the validated recommendations, else those shown', () => {
    expect(exportOf(input({ withProposed: true }), meta).nextSteps).toEqual([1])
    const onlyProposed = input({
      withProposed: true,
      recommendations: [rec('r2', { status: 'proposed' })],
    })
    expect(exportOf(onlyProposed, meta).nextSteps).toEqual([1])
  })

  it('gives the deck outline, pages merged, with the items of each section', () => {
    const many = input({
      insights: Array.from({ length: 8 }, (_, n) => insight(`i${n}`)),
    })
    const out = exportOf(many, meta)
    expect(out.outline.map((s) => s.kind)).toEqual([
      'title',
      'takeaways',
      'context',
      'method',
      'numbers',
      'insightsAtAGlance',
      ...Array.from({ length: 8 }, () => 'insight'),
      'recommendations',
      'matrix',
      'nextSteps',
      'thanks',
    ])
    const glance = out.outline.find((s) => s.kind === 'insightsAtAGlance')
    expect(glance).toMatchObject({ group: 'blocks', insights: [1, 2, 3, 4, 5, 6, 7, 8] })
    expect(out.outline.filter((s) => s.kind === 'insight').map((s) => s.insights)).toEqual(
      Array.from({ length: 8 }, (_, n) => [n + 1]),
    )
    expect(out.outline.find((s) => s.kind === 'takeaways')?.recommendations).toEqual([1])
  })

  it('gives empty lists and a title and thanks only for an empty project', () => {
    const out = exportOf(
      input({
        takeaways: null,
        insights: [],
        recommendations: [],
        studies: [],
        project: { name: 'P', goal: '', team: null },
      }),
      meta,
    )
    expect(out.insights).toEqual([])
    expect(out.recommendations).toEqual([])
    expect(out.takeaways).toBeNull()
    expect(out.numbers).toMatchObject({ insights: 0, recommendations: 0 })
    expect(out.outline.map((s) => s.kind)).toEqual(['title', 'thanks'])
  })

  it('gives the AI draft of the takeaways only with what is still to decide, as a draft', () => {
    const takeaways = { text: bi('Saved.'), toValidate: 1, draft: bi('Draft.') }
    expect(exportOf(input({ takeaways }), meta).takeaways).toEqual({
      text: 'Saved.',
      draft: false,
      toValidate: 1,
    })
    expect(exportOf(input({ takeaways, withProposed: true }), meta).takeaways).toEqual({
      text: 'Draft.',
      draft: true,
      toValidate: 0,
    })
  })

  it('gives the facts of each insight only when asked, worded, verbatims in full for the team', () => {
    const fact = {
      id: 'f1',
      role: 'support' as const,
      studyId: 's1',
      source: 'interview' as const,
      participants: ['P01'],
      properties: { P01: { Department: 'Sales' } },
      status: 'edited' as const,
      statement: bi('Teams keep lists'),
      verbatims: [{ participant: 'P01', text: 'Sam Example keeps a list.' }],
    }
    const data = input({ insights: [insight('a', { linkedFacts: [fact] })] })
    expect(exportOf(data, meta).insights[0]).not.toHaveProperty('linkedFacts')
    expect(exportOf(data, meta).withFacts).toBe(false)
    const out = exportOf({ ...data, language: 'fr' }, { ...meta, withFacts: true })
    expect(out.withFacts).toBe(true)
    expect(out.insights[0]?.linkedFacts).toEqual([
      {
        id: 'f1',
        role: 'support',
        status: 'edited',
        toValidate: false,
        studyId: 's1',
        source: 'interview',
        participants: ['P01'],
        properties: { P01: { Department: 'Sales' } },
        statement: 'Teams keep lists (fr)',
        verbatims: [{ participant: 'P01', text: '[…] keeps a list.' }],
      },
    ])
    const reader = exportOf(data, { ...meta, withFacts: true, reader: true })
    expect(reader.insights[0]?.linkedFacts?.[0]?.verbatims).toEqual([])
    expect(reader.insights[0]?.linkedFacts?.[0]?.participants).toEqual(['Participant 1'])
    expect(reader.insights[0]?.linkedFacts?.[0]?.properties).toEqual({})
    expect(JSON.stringify(reader)).not.toContain('Sales')
  })

  it('matches the response contract, so the route never fails to send it', () => {
    const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
    const data = input({
      withProposed: true,
      studies: [{ ...study, id: id(1) }],
      insights: [
        insight(id(2), {
          linkedFacts: [
            {
              id: id(3),
              role: 'counter',
              studyId: id(1),
              source: 'usability',
              participants: ['P01'],
              properties: { P01: { Department: 'Sales' } },
              status: 'proposed',
              statement: bi('A fact'),
              verbatims: [],
            },
          ],
        }),
      ],
      recommendations: [rec(id(4), { insights: [id(2)] })],
    })
    for (const reader of [false, true])
      for (const withFacts of [false, true])
        expect(() =>
          DebriefExport.parse(exportOf(data, { ...meta, projectId: id(5), reader, withFacts })),
        ).not.toThrow()
  })

  it('is the same for the same input, apart from when it was made', () => {
    const a = exportOf(input(), meta)
    const b = exportOf(input(), { ...meta, madeAt: new Date('2026-12-04T10:00:00Z') })
    expect({ ...a, madeAt: '' }).toEqual({ ...b, madeAt: '' })
  })
})
