import type { InsightCard as Card, InsightConfidence } from '@goodresearch/api-client'
import { Badge, badgeVariants } from '@goodresearch/ui/components/badge'
import {
  CheckIcon,
  CircleDashedIcon,
  CircleHelpIcon,
  HeartIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  XIcon,
} from '@goodresearch/ui/components/icons'
import { Tooltip, TooltipContent, TooltipTrigger } from '@goodresearch/ui/components/tooltip'
import { useLingui } from '@lingui/react/macro'
import {
  CONFIDENCES,
  INSIGHT_POLARITIES,
  INSIGHT_STATUSES,
  CONFIDENCE_LEVELS as LEVELS,
  POLARITY_FILLS,
} from './labels.ts'

/** A text in the viewer's language, or the other one while it is being translated. */
export const useBilingual = () => {
  const { t, i18n } = useLingui()
  const fr = i18n.locale.startsWith('fr')
  return (
    text: { en: string; fr: string },
    translation: Card['translation'] = 'done',
  ): { text: string; note: string | null } => {
    const mine = fr ? text.fr : text.en
    const other = fr ? text.en : text.fr
    if (mine || !other) return { text: mine, note: null }
    return {
      text: other,
      note: translation === 'translating' ? t`Translating…` : t`Not translated into your language`,
    }
  }
}

/** FR-008: how the confidence is computed, and what "high" still needs. */
export function ConfidenceExplained({ confidence: c }: { confidence: InsightConfidence }) {
  const { t, i18n } = useLingui()
  return (
    <span className="grid gap-1 text-left">
      <span>{t`${c.support} participants support it, ${c.counter} go against it, out of ${c.panel} participants with accepted facts.`}</span>
      {c.panelIfAccepted > c.panel ? (
        <span>{t`${c.panelIfAccepted - c.panel} more participants have facts still to validate.`}</span>
      ) : null}
      <span>{t`High from ${c.highAt} supporting participants (5, or 30% of the panel when more); medium from 3.`}</span>
      {c.respondents > 0 ? (
        <span>{t`Survey facts add ${c.respondents} respondents; a survey fact on 30 respondents or more raises the confidence one level, at most to high.`}</span>
      ) : null}
      {c.lowered ? (
        <span>{t`Counter-evidence from at least half as many participants lowers it one level.`}</span>
      ) : null}
      {c.level !== 'high' && c.missingForHigh > 0 ? (
        <span>{t`For high: ${c.missingForHigh} more supporting participants.`}</span>
      ) : null}
      {c.pendingSupport + c.pendingCounter > 0 ? (
        <span>{t`Facts still to validate add ${c.pendingSupport} participants for and ${c.pendingCounter} against: once accepted, the confidence would be ${i18n._(LEVELS[c.levelIfAccepted])}.`}</span>
      ) : null}
    </span>
  )
}

const CONFIDENCE_ICONS = {
  high: ShieldCheckIcon,
  medium: CircleHelpIcon,
  low: CircleDashedIcon,
} as const

/** The confidence as an icon, a text label and its explanation (FR-019: never colour alone). */
export function ConfidenceBadge({ confidence }: { confidence: InsightConfidence }) {
  const { i18n } = useLingui()
  const Icon = CONFIDENCE_ICONS[confidence.level]
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            // Above the card's own button, which covers the whole card.
            className={`relative z-10 ${badgeVariants({
              variant: confidence.level === 'high' ? 'secondary' : 'outline',
            })}`}
          />
        }
      >
        <Icon aria-hidden />
        {i18n._(CONFIDENCES[confidence.level])}
      </TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <ConfidenceExplained confidence={confidence} />
      </TooltipContent>
    </Tooltip>
  )
}

export function PolarityBadge({ polarity }: { polarity: Card['polarity'] }) {
  const { i18n } = useLingui()
  return (
    <Badge
      variant="outline"
      className={`border-transparent text-foreground ${POLARITY_FILLS[polarity]}`}
    >
      {i18n._(INSIGHT_POLARITIES[polarity])}
    </Badge>
  )
}

/** Spec 041 FR-018: how many of its facts were reviewed, kept and dismissed. */
export function ReviewProgress({ review: r }: { review: Card['review'] }) {
  const { t } = useLingui()
  if (r.total === 0) return null
  const reviewed = r.kept + r.dismissed
  return (
    <div className="flex items-center gap-2 text-muted-foreground text-xs">
      <div
        role="img"
        aria-label={t`${reviewed} of ${r.total} facts reviewed: ${r.kept} kept, ${r.dismissed} dismissed`}
        className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <span className="bg-polarity-positive" style={{ width: `${(r.kept / r.total) * 100}%` }} />
        <span
          className="bg-polarity-negative"
          style={{ width: `${(r.dismissed / r.total) * 100}%` }}
        />
      </div>
      <span aria-hidden className="inline-flex items-center gap-0.5 tabular-nums">
        <HeartIcon className="size-3 fill-current text-success" />
        {r.kept}
      </span>
      <span aria-hidden className="inline-flex items-center gap-0.5 tabular-nums">
        <XIcon className="size-3 text-destructive" />
        {r.dismissed}
      </span>
      <span aria-hidden className="tabular-nums">
        {reviewed}/{r.total}
      </span>
      {r.toReview === 0 ? (
        <span className="inline-flex items-center gap-0.5 text-foreground">
          <CheckIcon aria-hidden className="size-3" />
          {t`Reviewed`}
        </span>
      ) : null}
    </div>
  )
}

/** One insight in the left pane: selecting it shows its facts in the right pane. */
/**
 * Spec 042 US4: the insight's counted participants per value of the property chosen, for and
 * against ("Sales 2 · Support 1 · No value 1").
 */
export function GroupsLine({ groups }: { groups: NonNullable<Card['groups']> }) {
  const { t } = useLingui()
  if (groups.length === 0) return null
  return (
    <ul aria-label={t`Participants per group`} className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      {groups.map((g) => (
        <li key={g.value ?? '-'} className="tabular-nums">
          <span className={g.value === null ? 'text-muted-foreground' : 'font-medium'}>
            {g.value ?? t`No value`}
          </span>{' '}
          {g.support > 0 ? <span>{g.support}</span> : null}
          {g.counter > 0 ? (
            <span className="ml-1 text-destructive">{t`(against ${g.counter})`}</span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function InsightCardView({
  insight,
  selected,
  onSelect,
  onPreview,
}: {
  insight: Card
  selected: boolean
  onSelect: () => void
  /** The pointer or the focus is on it: its details may load before the click. */
  onPreview?: () => void
}) {
  const { t, i18n } = useLingui()
  const bilingual = useBilingual()
  const { text, note } = bilingual(insight.statement, insight.translation)
  const c = insight.confidence
  return (
    <article
      aria-label={text}
      className={`relative grid cursor-pointer gap-2 rounded-md border bg-card p-3 hover:border-primary/60 ${selected ? 'border-primary ring-1 ring-primary' : ''} ${insight.status === 'rejected' ? 'opacity-70' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="ghost" className="px-0 font-semibold tabular-nums">
          #{insight.number}
        </Badge>
        <Badge variant={insight.status === 'proposed' ? 'outline' : 'secondary'}>
          {i18n._(INSIGHT_STATUSES[insight.status])}
        </Badge>
        <ConfidenceBadge confidence={c} />
        <PolarityBadge polarity={insight.polarity} />
        {insight.evidenceChanged > 0 ? (
          <Badge variant="outline">
            <TriangleAlertIcon aria-hidden />
            {t`Evidence changed (${insight.evidenceChanged})`}
          </Badge>
        ) : null}
        {insight.toValidate > 0 ? (
          <Badge variant="outline">{t`Facts to validate (${insight.toValidate})`}</Badge>
        ) : null}
        {insight.suggested > 0 ? (
          <Badge variant="outline">{t`Suggested facts (${insight.suggested})`}</Badge>
        ) : null}
      </div>
      <button
        type="button"
        className="text-left font-medium after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        aria-pressed={selected}
        onClick={onSelect}
        onPointerEnter={onPreview}
        onFocus={onPreview}
      >
        {text}
      </button>
      {note ? <p className="text-muted-foreground text-xs">{note}</p> : null}
      <span className="text-muted-foreground text-sm">
        {c.pendingSupport + c.pendingCounter > 0
          ? t`For ${c.support} (+${c.pendingSupport} to validate) · against ${c.counter} (+${c.pendingCounter} to validate) participants`
          : t`For ${c.support} · against ${c.counter} participants`}
        {c.respondents > 0 ? ` · ${t`${c.respondents} respondents`}` : ''}
      </span>
      <ReviewProgress review={insight.review} />
      {insight.groups ? <GroupsLine groups={insight.groups} /> : null}
    </article>
  )
}
