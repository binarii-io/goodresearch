import {
  type DeckInput,
  deckContent,
  type InsightGroup,
  maskedQuote,
  type Slide,
  slidesOf,
  unbreakable,
} from './deck.ts'

/** Bumped on any change of the file's shape (spec 040). */
export const EXPORT_VERSION = 2

/** What each part holds: the file's own documentation, for an agent reading it alone. */
const ABOUT = {
  file: 'The data of a research project debrief, exported from Goodresearch for an agent to build its own slides. It holds what the app debrief deck shows with the same options, raw and grouped by kind, not laid out in slides. Content texts are in `language`.',
  options:
    '`withProposed`: items still to decide are included, each marked `toValidate: true`, and every figure counts their facts too. `reader`: exported by a reader outside the team, so quotes and owners are withheld (null) and known names are masked.',
  project: 'The research project: name, goal and team.',
  studies:
    'The studies the exporting person can open. `interviews` counts retained interviews, sessions or responses; `participants` counts people with decided facts; `participantsToValidate` those known only from facts still to decide (0 unless `withProposed`).',
  numbers:
    'Totals over the studies: studies, interviews, participants (with those to validate when `withProposed`), distinct guide themes, first and last dates, and how many insights and recommendations are shown.',
  takeaways:
    'The key takeaways: `text`; `draft` is true when it is the AI draft not validated by a person; `toValidate` counts the items still to decide it rests on. Null when there is none.',
  insights:
    'Findings across the studies, most solid first; `number` is their number in the deck. `group`: works (positive), blocks (negative) or findings. `level`: confidence. `support` and `counter`: participants for and against, out of `panel`. `facts`: supporting facts counted. `counterEvidence` and `minorityView`: nuances or null. `quote`: the emblematic verbatim with the participant code, or null.',
  recommendations:
    'Actions, by priority then support; `number` is their number in the deck. `kind`: build, test or investigate. `impact` and `effort`: high, medium or low; `priority` grows with impact and low effort. `evidence`: the lowest confidence of the insights it rests on. `owner`: who does it, null when not assigned (or withheld for a reader). `insights`: the numbers of the insights it rests on.',
  linkedFacts:
    'With `withFacts`, each insight has `linkedFacts`: the facts it rests on (`role: support`) and those against (`role: counter`), counted as its figures are: accepted or edited ones, and those still to decide (`status: proposed`) when `withProposed`. Each gives its `statement`, `studyId` (see `studies`), `source` (interview, survey or usability), participant codes (neutral labels, `Participant 1`…, for a reader), `properties`: the classification values of each participant by code then property name, as the team set them (department, job…; empty for a reader and for survey respondents), and its `verbatims` in full (none for a reader). Without `withFacts`, `linkedFacts` is absent.',
  nextSteps: 'Who does what: the numbers of the recommendations listed, in order.',
  outline:
    'The sections of the app deck in order, with the numbers of the insights and recommendations each shows: a suggestion to follow or ignore.',
} as const

type SectionKind =
  | 'title'
  | 'takeaways'
  | 'context'
  | 'method'
  | 'numbers'
  | 'insightsAtAGlance'
  | 'insight'
  | 'nuances'
  | 'recommendations'
  | 'matrix'
  | 'nextSteps'
  | 'thanks'

type Section = {
  kind: SectionKind
  group?: InsightGroup
  insights: number[]
  recommendations: number[]
}

const SECTION: Record<Slide['kind'], SectionKind> = {
  title: 'title',
  takeaways: 'takeaways',
  context: 'context',
  method: 'method',
  numbers: 'numbers',
  insightsTable: 'insightsAtAGlance',
  insight: 'insight',
  nuances: 'nuances',
  recommendations: 'recommendations',
  matrix: 'matrix',
  nextSteps: 'nextSteps',
  thanks: 'thanks',
}

/** The deck's sections from its slides: the pages of one section merged into one. */
const outlineOf = (
  slides: readonly Slide[],
  content: ReturnType<typeof deckContent>,
): Section[] => {
  const out: Section[] = []
  for (const slide of slides) {
    const section: Section = { kind: SECTION[slide.kind], insights: [], recommendations: [] }
    switch (slide.kind) {
      case 'takeaways':
        section.recommendations = content.recommendations
          .slice(0, slide.recommendations.length)
          .map((r) => r.number)
        break
      case 'insightsTable':
        section.group = slide.group
        section.insights = slide.rows.map((r) => r.number)
        break
      case 'insight':
        section.insights = [slide.number]
        break
      case 'recommendations':
        section.recommendations = slide.rows.map((r) => r.number)
        break
      case 'matrix':
        section.recommendations = slide.items.map((r) => r.number)
        break
      default:
        break
    }
    const previous = out.at(-1)
    // A paged section (tables, nuances, next steps) is one section; each insight is its own.
    const paged = 'page' in slide && slide.page > 1
    if (paged && previous && previous.kind === section.kind && previous.group === section.group) {
      previous.insights.push(...section.insights)
      previous.recommendations.push(...section.recommendations)
    } else out.push(section)
  }
  // Nuances and next steps list items the slides do not number: taken from the content.
  const nuances = out.find((s) => s.kind === 'nuances')
  if (nuances)
    nuances.insights = content.insights
      .filter((i) => i.counterEvidence || i.minorityView)
      .map((i) => i.number)
  const steps = out.find((s) => s.kind === 'nextSteps')
  if (steps) steps.recommendations = content.steps.map((r) => r.number)
  return out
}

/**
 * Spec 040: the debrief's data for an agent. Built from the same content as the deck, with the
 * same options, so it holds what the deck shows and nothing more (FR-005 to FR-007, FR-013).
 */
export const exportOf = (
  input: DeckInput,
  meta: {
    readonly projectId: string
    readonly madeAt: Date
    readonly reader: boolean
    readonly withFacts?: boolean | undefined
  },
) => {
  const lang = input.language
  const text = (b: { readonly en: string; readonly fr: string }) =>
    unbreakable((b[lang] || b[lang === 'en' ? 'fr' : 'en']).trim())
  const content = deckContent(input)
  // Spec 026: a participant label may be a real name (a usability session not anonymised).
  // A reader gets a neutral label per person instead, the same throughout the file.
  const neutral = new Map<string, string>()
  const label = (participant: string) => {
    if (!meta.reader) return participant
    const known = neutral.get(participant)
    if (known) return known
    const next = `Participant ${neutral.size + 1}`
    neutral.set(participant, next)
    return next
  }
  const slides = slidesOf(content)
  return {
    format: 'goodresearch.debrief-export' as const,
    version: EXPORT_VERSION as typeof EXPORT_VERSION,
    madeAt: meta.madeAt.toISOString(),
    language: content.language,
    withProposed: content.withProposed,
    reader: meta.reader,
    withFacts: meta.withFacts ?? false,
    about: { ...ABOUT } as Record<string, string>,
    project: { id: meta.projectId, ...content.project },
    studies: content.studies.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      interviews: s.interviews,
      first: s.first,
      last: s.last,
      themes: [...s.themes],
      questions: s.questions,
      participants: s.participants,
      participantsToValidate: s.participantsToValidate,
    })),
    numbers: {
      studies: content.studies.length,
      ...content.totals,
      insights: content.insights.length,
      recommendations: content.recommendations.length,
    },
    takeaways: content.takeaways.text ? { ...content.takeaways } : null,
    insights: content.insights.map(({ linkedFacts, ...i }) => ({
      ...i,
      status: i.status as 'validated' | 'edited' | 'proposed',
      ...(meta.withFacts
        ? {
            linkedFacts: linkedFacts.map((f) => ({
              id: f.id,
              role: f.role,
              status: f.status,
              toValidate: f.status === 'proposed',
              studyId: f.studyId,
              source: f.source,
              participants: f.participants.map(label),
              properties: meta.reader ? {} : f.properties,
              statement: text(f.statement),
              verbatims: meta.reader
                ? []
                : f.verbatims.map((v) => ({
                    participant: v.participant,
                    text: maskedQuote(v.text, input.names),
                  })),
            })),
          }
        : {}),
    })),
    recommendations: content.recommendations.map((r) => ({
      ...r,
      status: r.status as 'validated' | 'edited' | 'proposed',
    })),
    nextSteps: content.steps.map((r) => r.number),
    outline: outlineOf(slides, content),
  }
}
