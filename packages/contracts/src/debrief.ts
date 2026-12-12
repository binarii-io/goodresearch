import { z } from 'zod'
import { Id, Language } from './common.ts'

/** Spec 015: the debrief deck of a project, built on the fly, and its Google Slides copy. */
const Level = z.enum(['high', 'medium', 'low'])
const Kind = z.enum(['build', 'test', 'investigate'])
const Polarity = z.enum(['positive', 'negative', 'neutral', 'mixed'])
const Who = z.object({ id: z.string(), name: z.string().nullable() })
const Paged = { page: z.number().int(), pages: z.number().int() }
/** Holds something still to decide (FR-003). */
const toValidate = z.boolean()

/** One slide, typed by its kind; the project's own texts in the deck's language. */
export const DeckSlide = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('title'),
      title: z.string(),
      interviews: z.number().int(),
      first: z.string().nullable(),
      last: z.string().nullable(),
      participants: z.number().int(),
      team: z.string().nullable(),
    }),
    z.object({
      kind: z.literal('takeaways'),
      text: z.string(),
      /** The text is the AI draft, not validated by a person. */
      draft: z.boolean(),
      toValidate: z.number().int(),
      recommendations: z.array(z.object({ action: z.string(), toValidate })),
    }),
    z.object({
      kind: z.literal('context'),
      goal: z.string(),
      studies: z.array(z.object({ name: z.string(), type: z.string() })),
    }),
    z.object({
      kind: z.literal('method'),
      studies: z.array(
        z.object({
          name: z.string(),
          type: z.string(),
          interviews: z.number().int(),
          themes: z.array(z.string()),
          questions: z.number().int(),
        }),
      ),
    }),
    z.object({
      kind: z.literal('numbers'),
      interviews: z.number().int(),
      participants: z.number().int(),
      /** Of the participants, those known only from facts still to decide (FR-003). */
      toValidate: z.number().int(),
      studies: z.number().int(),
      themes: z.number().int(),
      first: z.string().nullable(),
      last: z.string().nullable(),
    }),
    z.object({
      kind: z.literal('insightsTable'),
      group: z.enum(['works', 'blocks', 'findings']),
      ...Paged,
      rows: z.array(
        z.object({
          number: z.number().int(),
          statement: z.string(),
          theme: z.string().nullable(),
          level: Level,
          support: z.number().int(),
          panel: z.number().int(),
          toValidate,
        }),
      ),
    }),
    z.object({
      kind: z.literal('insight'),
      number: z.number().int(),
      theme: z.string().nullable(),
      statement: z.string(),
      description: z.string(),
      level: Level,
      polarity: Polarity,
      support: z.number().int(),
      counter: z.number().int(),
      panel: z.number().int(),
      facts: z.number().int(),
      counterEvidence: z.string().nullable(),
      minorityView: z.string().nullable(),
      /** The emblematic verbatim, with its participant's code (FR-004). */
      quote: z.object({ participant: z.string(), text: z.string() }).nullable(),
      toValidate,
    }),
    z.object({
      kind: z.literal('nuances'),
      ...Paged,
      items: z.array(
        z.object({
          statement: z.string(),
          counterEvidence: z.string().nullable(),
          minorityView: z.string().nullable(),
          toValidate,
        }),
      ),
    }),
    z.object({
      kind: z.literal('recommendations'),
      ...Paged,
      rows: z.array(
        z.object({
          number: z.number().int(),
          action: z.string(),
          kind: Kind,
          impact: Level,
          effort: Level,
          priority: z.number().int(),
          evidence: Level.nullable(),
          toValidate,
        }),
      ),
    }),
    z.object({
      kind: z.literal('matrix'),
      items: z.array(
        z.object({
          number: z.number().int(),
          action: z.string(),
          kind: Kind,
          impact: Level,
          effort: Level,
          toValidate,
        }),
      ),
    }),
    z.object({
      kind: z.literal('nextSteps'),
      ...Paged,
      rows: z.array(
        z.object({
          action: z.string(),
          owner: z.string().nullable(),
          measure: z.string().nullable(),
          toValidate,
        }),
      ),
    }),
    z.object({ kind: z.literal('thanks'), title: z.string() }),
  ])
  .meta({ id: 'DeckSlide' })

export const PublishedDeck = z
  .object({
    link: z.string(),
    studyId: Id,
    language: Language,
    withProposed: z.boolean(),
    publishedBy: Who,
    publishedAt: z.string(),
  })
  .meta({ id: 'PublishedDeck' })

export const DebriefView = z
  .object({
    language: Language,
    slides: z.array(DeckSlide),
    published: PublishedDeck.nullable(),
    /** The deck now differs from the one published (in its language and options). */
    outOfDate: z.boolean(),
    /** The published deck was built from other studies than this person can open. */
    otherAccess: z.boolean(),
    /** An AI draft of the key takeaways not used yet (shown with what is still to decide). */
    takeawaysDraft: z.boolean(),
    /** The project's studies whose folder the person can write to. */
    folders: z.array(z.object({ studyId: Id, name: z.string() })),
    counts: z.object({
      insights: z.object({ validated: z.number().int(), toDecide: z.number().int() }),
      recommendations: z.object({ validated: z.number().int(), toDecide: z.number().int() }),
    }),
  })
  .meta({ id: 'DebriefView' })

export const DebriefQuery = z.object({
  withProposed: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
})

export const PublishDebrief = z
  .object({ studyId: Id, language: Language, withProposed: z.boolean() })
  .meta({ id: 'PublishDebrief' })

export const UpdateDebrief = z
  .object({
    /** Replace the changes made in Google Slides (FR-009). */
    replace: z.boolean().default(false),
  })
  .meta({ id: 'UpdateDebrief' })

/** Spec 040: the debrief's data for an agent, in the deck's language and options. */
export const DebriefExportQuery = z.object({
  language: Language.optional(),
  withProposed: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  /** Each insight also gives the facts it rests on and against. */
  withFacts: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
})

const LinkedFact = z.object({
  id: Id,
  role: z.enum(['support', 'counter']),
  status: z.enum(['accepted', 'edited', 'proposed']),
  toValidate,
  studyId: Id,
  source: z.enum(['interview', 'survey', 'usability']),
  participants: z.array(z.string()),
  /** Spec 042: each participant's property values, by code then property name; empty for a reader. */
  properties: z.record(z.string(), z.record(z.string(), z.string())),
  statement: z.string(),
  /** In full, known names masked; none for a reader. */
  verbatims: z.array(z.object({ participant: z.string(), text: z.string() })),
})

const ShownStatus = z.enum(['validated', 'edited', 'proposed'])
const Numbers = z.array(z.number().int())

export const DebriefExport = z
  .object({
    format: z.literal('goodresearch.debrief-export'),
    /** Bumped on any change of shape. */
    version: z.literal(2),
    madeAt: z.string(),
    language: Language,
    /** Items still to decide are included, marked `toValidate`. */
    withProposed: z.boolean(),
    /** Exported by a reader outside the team: no quotes, no owners, known names masked. */
    reader: z.boolean(),
    /** Each insight gives its `linkedFacts`. */
    withFacts: z.boolean(),
    /** What each part holds, for an agent reading the file alone. */
    about: z.record(z.string(), z.string()),
    project: z.object({
      id: Id,
      name: z.string(),
      goal: z.string(),
      team: z.string().nullable(),
    }),
    studies: z.array(
      z.object({
        id: Id,
        name: z.string(),
        type: z.string(),
        interviews: z.number().int(),
        first: z.string().nullable(),
        last: z.string().nullable(),
        themes: z.array(z.string()),
        questions: z.number().int(),
        participants: z.number().int(),
        participantsToValidate: z.number().int(),
      }),
    ),
    numbers: z.object({
      studies: z.number().int(),
      interviews: z.number().int(),
      participants: z.number().int(),
      participantsToValidate: z.number().int(),
      themes: z.number().int(),
      first: z.string().nullable(),
      last: z.string().nullable(),
      insights: z.number().int(),
      recommendations: z.number().int(),
    }),
    takeaways: z
      .object({ text: z.string(), draft: z.boolean(), toValidate: z.number().int() })
      .nullable(),
    insights: z.array(
      z.object({
        number: z.number().int(),
        id: Id,
        status: ShownStatus,
        toValidate,
        group: z.enum(['works', 'blocks', 'findings']),
        theme: z.string().nullable(),
        statement: z.string(),
        description: z.string(),
        level: Level,
        polarity: Polarity,
        support: z.number().int(),
        counter: z.number().int(),
        panel: z.number().int(),
        facts: z.number().int(),
        counterEvidence: z.string().nullable(),
        minorityView: z.string().nullable(),
        quote: z.object({ participant: z.string(), text: z.string() }).nullable(),
        linkedFacts: z.array(LinkedFact).optional(),
      }),
    ),
    recommendations: z.array(
      z.object({
        number: z.number().int(),
        id: Id,
        status: ShownStatus,
        toValidate,
        action: z.string(),
        successMeasure: z.string().nullable(),
        kind: Kind,
        impact: Level,
        effort: Level,
        priority: z.number().int(),
        evidence: Level.nullable(),
        owner: z.string().nullable(),
        /** Numbers of the shown insights it rests on. */
        insights: Numbers,
      }),
    ),
    /** Numbers of the recommendations listed under "who does what". */
    nextSteps: Numbers,
    /** The app's deck sections in order: a suggestion. */
    outline: z.array(
      z.object({
        kind: z.enum([
          'title',
          'takeaways',
          'context',
          'method',
          'numbers',
          'insightsAtAGlance',
          'insight',
          'nuances',
          'recommendations',
          'matrix',
          'nextSteps',
          'thanks',
        ]),
        group: z.enum(['works', 'blocks', 'findings']).optional(),
        insights: Numbers,
        recommendations: Numbers,
      }),
    ),
  })
  .meta({ id: 'DebriefExport' })
