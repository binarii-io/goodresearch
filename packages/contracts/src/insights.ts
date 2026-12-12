import { z } from 'zod'
import { Id, Version } from './common.ts'
import { Polarity, Translation } from './facts.ts'

/** Spec 013: insights of a project, over the accepted facts of its studies. */
export const InsightStatus = z.enum(['proposed', 'validated', 'edited', 'rejected'])
export const InsightOrigin = z.enum(['ai', 'person'])
export const ConfidenceLevel = z.enum(['high', 'medium', 'low'])
export const InsightPolarity = z.enum(['positive', 'negative', 'neutral', 'mixed'])
export const LinkRole = z.enum(['support', 'counter'])
export const LinkState = z.enum(['counted', 'suggested', 'unlinked'])
/** Spec 041: a person's review of a link; a dismissed one is `unlinked`. */
export const LinkReview = z.enum(['to-review', 'kept'])
/** The linked fact now (research R7). */
export const LinkedFactState = z.enum([
  'accepted',
  'to-decide',
  'not-accepted',
  'deleted',
  'outside',
  'changed',
])
export const InsightScope = z.enum(['all', 'unlinked'])
export const InsightsFailure = z.enum([
  'AI_PROVIDER_REQUIRED',
  'AI_FAILED',
  'INVALID_ANSWER',
  'INTERRUPTED',
  'NO_FACTS',
  'NO_INSIGHTS',
])

const Who = z.object({ id: z.string(), name: z.string().nullable() })

/** A theme of the project: the guides' theme sections merged by title, or "Other" (`other`). */
export const InsightTheme = z
  .object({ key: z.string(), title: z.string().nullable() })
  .meta({ id: 'InsightTheme' })

/** Computed by the app, never by the AI (FR-008). */
export const InsightConfidence = z
  .object({
    level: ConfidenceLevel,
    /** Participants of the counted supporting and counter facts. */
    support: z.number().int(),
    /** Spec 029: survey respondents behind the supporting facts, the largest base per study. */
    respondents: z.number().int(),
    counter: z.number().int(),
    panel: z.number().int(),
    /** The supporting participants "high" needs. */
    highAt: z.number().int(),
    /** Participants still missing for "high"; 0 when only counter-evidence holds it back. */
    missingForHigh: z.number().int(),
    /** Counter-evidence lowered it one level. */
    lowered: z.boolean(),
    /** Participants the linked facts still to decide would add once accepted. */
    pendingSupport: z.number().int(),
    pendingCounter: z.number().int(),
    /** The panel and the level once those facts are accepted. */
    panelIfAccepted: z.number().int(),
    levelIfAccepted: ConfidenceLevel,
  })
  .meta({ id: 'InsightConfidence' })

const Bilingual = z.object({ en: z.string(), fr: z.string() })

export const InsightCard = z
  .object({
    id: Id,
    version: Version,
    theme: InsightTheme,
    statement: Bilingual,
    status: InsightStatus,
    origin: InsightOrigin,
    translation: Translation,
    confidence: InsightConfidence,
    polarity: InsightPolarity,
    /** Counted links whose fact changed since (FR-012). */
    evidenceChanged: z.number().int(),
    suggested: z.number().int(),
    /** Linked facts still to decide in their study: counted once accepted. */
    toValidate: z.number().int(),
    /** Spec 041: the insight's place among the project's insights (theme, then creation). */
    number: z.number().int(),
    /** Spec 041: where the review of its facts stands. */
    review: z.object({
      total: z.number().int(),
      kept: z.number().int(),
      dismissed: z.number().int(),
      toReview: z.number().int(),
    }),
    /** Spec 042: its counted participants per value of the property chosen (`null`: no value). */
    groups: z
      .array(
        z.object({
          value: z.string().nullable(),
          support: z.number().int(),
          counter: z.number().int(),
        }),
      )
      .optional(),
  })
  .meta({ id: 'InsightCard' })

export const InsightRunView = z
  .object({
    id: Id,
    calls: z.number().int(),
    callsDone: z.number().int(),
    leftOut: z.number().int(),
    failure: InsightsFailure.nullable(),
    stopping: z.boolean(),
    startedBy: Who,
    finished: z.boolean(),
  })
  .meta({ id: 'InsightRunView' })

export const InsightsQuery = z.object({
  theme: z.string().max(200).optional(),
  status: InsightStatus.optional(),
  confidence: ConfidenceLevel.optional(),
  polarity: InsightPolarity.optional(),
  /** Spec 041: insights with facts to review, or with none left. */
  review: z.enum(['to-review', 'done']).optional(),
  /** Spec 042: a person property to break the insights down by. */
  by: z.uuid().optional(),
  /** Spec 042: insights with a supporting participant of this value (`-`: no value). */
  value: z.string().max(120).optional(),
})

export const InsightsOverview = z
  .object({
    themes: z.array(InsightTheme),
    insights: z.array(InsightCard),
    counts: z.object({
      proposed: z.number().int(),
      validated: z.number().int(),
      rejected: z.number().int(),
    }),
    /** Accepted facts of the project's studies and the participants they come from. */
    facts: z.number().int(),
    /** Facts not rejected, still to decide in their study. */
    factsToDecide: z.number().int(),
    panel: z.number().int(),
    run: InsightRunView.nullable(),
    lastRunCost: z.number().nullable(),
    /** The known part when a call has no price: see `costIncomplete`. */
    cost: z.number().nullable(),
    costIncomplete: z.boolean(),
    consentNeeded: z.boolean(),
    /** Spec 041: the review over the insights not rejected. */
    review: z.object({
      links: z.number().int(),
      reviewed: z.number().int(),
      insights: z.number().int(),
      done: z.number().int(),
    }),
    /** Spec 042: the properties of the project's studies (none for a reader, FR-012). */
    properties: z.array(z.object({ id: Id, name: z.string() })),
    /** Spec 042: the values of the property chosen, by number of participants. */
    values: z.array(z.string()),
    /** Spec 042 US4: survey respondents are in insights but not in the groups. */
    surveysLeftOut: z.boolean(),
  })
  .meta({ id: 'InsightsOverview' })

export const InsightLink = z
  .object({
    factId: Id,
    role: LinkRole,
    state: LinkState,
    origin: InsightOrigin,
    fact: LinkedFactState,
    studyId: Id.nullable(),
    sessionId: Id.nullable(),
    /** Spec 029: an interview's fact, or a survey's (no session, respondents instead). */
    source: z.enum(['interview', 'survey', 'usability']).nullable(),
    respondents: z.number().int().nullable(),
    participant: z.string().nullable(),
    /** The fact's version, to decide it from here; null when deleted. */
    version: Version.nullable(),
    /** Null when deleted, or when the viewer cannot open its study. */
    statement: Bilingual.nullable(),
    polarity: Polarity.nullable(),
    /** Spec 041: kept or still to review; a dismissed link has the state `unlinked`. */
    review: LinkReview,
    /** Spec 041: the project's other insights holding this fact, not dismissed there. */
    alsoIn: z.array(Id),
    /** Spec 041: the fact's quotes; none for a reader or a study the person cannot open. */
    verbatims: z.array(z.object({ text: z.string(), participant: z.string().nullable() })),
    /** Spec 042 US5: its participant's property values, in their study's order; none for a reader. */
    properties: z.array(z.object({ name: z.string(), value: z.string() })),
  })
  .meta({ id: 'InsightLink' })

export const InsightDetail = z
  .object({
    id: Id,
    version: Version,
    theme: InsightTheme,
    statement: Bilingual,
    description: Bilingual,
    counterEvidence: Bilingual,
    minorityView: Bilingual,
    status: InsightStatus,
    origin: InsightOrigin,
    translation: Translation,
    confidence: InsightConfidence,
    polarity: InsightPolarity,
    links: z.array(InsightLink),
    decidedBy: Who.nullable(),
  })
  .meta({ id: 'InsightDetail' })

const Statement = z.string().trim().min(1).max(200)
const Text = (max: number) => z.string().trim().max(max)
/** One language or both; the missing one is translated (spec 012 research R9). */
const Given = <T extends z.ZodType>(t: T) => z.object({ en: t.optional(), fr: t.optional() })

export const CreateInsight = z
  .object({
    themeKey: z.string().min(1).max(200),
    statement: Given(Statement),
    description: Given(Text(1000)).optional(),
    counterEvidence: Given(Text(500)).optional(),
    minorityView: Given(Text(500)).optional(),
    support: z.array(Id).min(1).max(200),
    counter: z.array(Id).max(200).optional(),
  })
  .meta({ id: 'CreateInsight' })

export const EditInsight = z
  .object({
    version: Version,
    themeKey: z.string().min(1).max(200).optional(),
    statement: Given(Statement).optional(),
    description: Given(Text(1000)).optional(),
    counterEvidence: Given(Text(500)).optional(),
    minorityView: Given(Text(500)).optional(),
  })
  .meta({ id: 'EditInsight' })

export const DecideInsight = z
  .object({ version: Version, decision: z.enum(['validate', 'reject']) })
  .meta({ id: 'DecideInsight' })

export const ValidateInsights = z
  .object({
    insights: z
      .array(z.object({ id: Id, version: Version }))
      .min(1)
      .max(200),
  })
  .meta({ id: 'ValidateInsights' })

export const InsightsBulkResult = z
  .object({ done: z.number().int(), changed: z.number().int() })
  .meta({ id: 'InsightsBulkResult' })

export const LinkFact = z.object({ version: Version, role: LinkRole }).meta({ id: 'LinkFact' })
/** Spec 041: keep, dismiss or undo one fact of an insight. */
export const ReviewFact = z
  .object({
    version: Version,
    decision: z.enum(['keep', 'dismiss', 'reset']),
    restore: z.enum(['counted', 'suggested']).optional(),
  })
  .meta({ id: 'ReviewFact' })
/** Spec 041: transfer (`keepHere: false`) or add a fact to another insight of the project. */
export const MoveFact = z
  .object({ version: Version, to: Id, keepHere: z.boolean() })
  .meta({ id: 'MoveFact' })
export const MoveFactAck = z
  .object({
    version: Version,
    target: z.object({ id: Id, version: Version }),
    /** `done`, or what kept the source as it was: the target holds the fact either way. */
    here: z.enum(['done', 'changed', 'needs-support']),
  })
  .meta({ id: 'MoveFactAck' })
export const InsightVersion = z.object({ version: Version }).meta({ id: 'InsightVersion' })
export const InsightVersionQuery = z.object({ version: z.coerce.number().int().nonnegative() })

export const ProjectFactsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  q: z.string().trim().max(200).optional(),
  polarity: Polarity.optional(),
  theme: z.string().max(200).optional(),
  study: Id.optional(),
  unlinked: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  status: z.enum(['accepted', 'to-decide']).optional(),
})

export const ProjectFact = z
  .object({
    id: Id,
    version: Version,
    studyId: Id,
    studyName: z.string(),
    /** Null for a survey fact (spec 029). */
    sessionId: Id.nullable(),
    source: z.enum(['interview', 'survey', 'usability']),
    respondents: z.number().int().nullable(),
    participant: z.string().nullable(),
    /** Null when the viewer cannot open its study (FR-018). */
    statement: Bilingual.nullable(),
    /** Spec 039: one status vocabulary for every fact; rejected facts are not listed. */
    status: z.enum(['to-decide', 'accepted', 'edited', 'rejected']),
    /** Spec 039 FR-009: the person can decide it from the project. */
    canDecide: z.boolean(),
    polarity: Polarity,
    theme: InsightTheme,
    insights: z.number().int(),
  })
  .meta({ id: 'ProjectFact' })

export const ProjectFactsPage = z
  .object({
    items: z.array(ProjectFact),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
    studies: z.array(z.object({ id: Id, name: z.string() })),
  })
  .meta({ id: 'ProjectFactsPage' })

/** The estimate also lists the studies to choose from: an empty choice is allowed. */
export const InsightRunRequest = z
  .object({
    studyIds: z.array(Id).max(100),
    scope: InsightScope,
    /** The facts still to decide are sent too (FR-003, update). */
    withProposed: z.boolean().default(false),
  })
  .meta({ id: 'InsightRunRequest' })

export const InsightRunEstimate = z
  .object({
    facts: z.number().int(),
    calls: z.number().int(),
    cost: z.number().nullable(),
    consentNeeded: z.boolean(),
    aiConnected: z.boolean(),
    /** The project's studies the person can open, with their accepted facts. */
    studies: z.array(
      z.object({
        id: Id,
        name: z.string(),
        facts: z.number().int(),
        toDecide: z.number().int(),
      }),
    ),
  })
  .meta({ id: 'InsightRunEstimate' })

export const StartInsightRun = z
  .object({
    studyIds: z.array(Id).min(1).max(100),
    scope: InsightScope,
    withProposed: z.boolean().default(false),
    consent: z.boolean(),
  })
  .meta({ id: 'StartInsightRun' })
export const InsightRunStarted = z.object({ runId: Id }).meta({ id: 'InsightRunStarted' })

export const InsightsParams = z.object({ projectId: Id })
export const InsightParams = z.object({ projectId: Id, insightId: Id })
export const InsightFactParams = z.object({ projectId: Id, insightId: Id, factId: Id })
export const InsightRunParams = z.object({ projectId: Id, runId: Id })
