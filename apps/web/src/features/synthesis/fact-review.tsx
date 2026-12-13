import {
  type InsightDetail,
  type InsightLink,
  useDecideAnyFact,
  useDecideFact,
  useLinkFact,
  useReviewInsightFact,
} from '@goodresearch/api-client'
import { Badge } from '@goodresearch/ui/components/badge'
import { Button } from '@goodresearch/ui/components/button'
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  HeartIcon,
  MergeIcon,
  PlusIcon,
  Undo2Icon,
  XIcon,
} from '@goodresearch/ui/components/icons'
import { InlineEdit } from '@goodresearch/ui/components/inline-edit'
import { Segmented, SegmentedItem } from '@goodresearch/ui/components/segmented'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@goodresearch/ui/components/select'
import { useLingui } from '@lingui/react/macro'
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { POLARITIES } from '../analysis/labels.ts'
import { errorMessage } from '../workspace/errors.ts'
import { useCanChange } from '../workspace/read-only.tsx'
import { FactSource } from './facts-panel.tsx'
import { useBilingual } from './insight-card.tsx'
import { LINKED_FACTS, REVIEW_FILTERS, type ReviewFilter } from './labels.ts'
import { MoveFactDialog } from './move-fact-dialog.tsx'

/** Beyond this many pixels a drag decides; under it the card comes back (research R8). */
const THRESHOLD = 120

type Decision = { factId: string; before: Pick<InsightLink, 'state' | 'review'> }
/** What the review keeps while the person moves between insights and modes (spec 041 US4). */
export type ReviewPlace = { filter: ReviewFilter; skipped: readonly string[]; at: string | null }
export const START: ReviewPlace = { filter: 'to-review', skipped: [], at: null }

const stateOf = (l: InsightLink): Exclude<ReviewFilter, 'all'> =>
  l.state === 'unlinked' ? 'dismissed' : l.review === 'kept' ? 'kept' : 'to-review'

/** A key typed in a field, a dialog or a menu is the field's, never a decision (FR-009). */
const typing = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return true
  return !!target.closest(
    '[role=dialog],[role=menu],[role=listbox],[role=alertdialog],[role=combobox]',
  )
}

/**
 * Spec 041: the facts of an insight, one card at a time: keep the ones that say what the insight
 * says, dismiss the others (they leave the insight), skip, undo; by buttons, keys or drag.
 */
export function FactReview({
  projectId,
  insight: i,
  number,
  place,
  onPlace,
  onNext,
  switching = false,
  onChanged,
}: {
  projectId: string
  insight: InsightDetail
  number: number | null
  place: ReviewPlace
  onPlace: (place: ReviewPlace) => void
  /** The next insight with facts to review, when there is one. */
  onNext: (() => void) | null
  /** Another insight is loading: what shows is the previous one, so no decision on it. */
  switching?: boolean
  onChanged: () => Promise<void>
}) {
  const { t, i18n } = useLingui()
  // A rejected insight's facts are read only (clarification 2026-12-12).
  const canChange = useCanChange() && i.status !== 'rejected'
  const bilingual = useBilingual()
  const review = useReviewInsightFact()
  const decideFact = useDecideFact()
  const editFact = useDecideAnyFact()
  const linkFact = useLinkFact()
  // The error of a save belongs to its fact: a save that ends after a move stays off the next card.
  const [editError, setEditError] = useState<{ factId: string; message: string } | null>(null)
  const [undo, setUndo] = useState<Decision[]>([])
  const [said, setSaid] = useState('')
  const [showInsight, setShowInsight] = useState(true)
  const [moving, setMoving] = useState<'transfer' | 'add' | null>(null)
  const [drag, setDrag] = useState(0)
  const [dragging, setDragging] = useState(false)
  // A decision and the refresh after it: the next one waits for the new version.
  const [working, setWorking] = useState(false)
  const start = useRef<{ x: number; id: number } | null>(null)
  const strip = useRef<HTMLOListElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const busy =
    working || switching || decideFact.isPending || editFact.isPending || linkFact.isPending

  // Supporting facts first, then those against, each by participant (FR-011). The order is taken
  // once per insight: a fact whose role changes keeps its number (spec 046).
  const rank = useRef<{ insightId: string; of: Map<string, number> }>({
    insightId: i.id,
    of: new Map(),
  })
  const ordered = useMemo(() => {
    if (rank.current.insightId !== i.id) rank.current = { insightId: i.id, of: new Map() }
    const of = rank.current.of
    const sorted = [...i.links].sort(
      (a, b) =>
        (a.role === b.role ? 0 : a.role === 'support' ? -1 : 1) ||
        (a.participant ?? '~').localeCompare(b.participant ?? '~'),
    )
    for (const l of sorted) if (!of.has(l.factId)) of.set(l.factId, of.size)
    return sorted.sort((a, b) => (of.get(a.factId) ?? 0) - (of.get(b.factId) ?? 0))
  }, [i.id, i.links])
  const counts = {
    'to-review': ordered.filter((l) => stateOf(l) === 'to-review').length,
    all: ordered.length,
    kept: ordered.filter((l) => stateOf(l) === 'kept').length,
    dismissed: ordered.filter((l) => stateOf(l) === 'dismissed').length,
  }
  const inFilter = ordered.filter((l) => place.filter === 'all' || stateOf(l) === place.filter)
  // Skipped cards go to the end, for this visit only (FR-007).
  const cards = [
    ...inFilter.filter((l) => !place.skipped.includes(l.factId)),
    ...place.skipped.flatMap((id) => inFilter.filter((l) => l.factId === id)),
  ]
  const index = Math.max(
    0,
    cards.findIndex((l) => l.factId === place.at),
  )
  const card = cards[index] ?? null
  // The current number stays in sight in the strip.
  const at = card?.factId
  useEffect(() => {
    if (at)
      strip.current
        ?.querySelector('[data-current]')
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [at])
  const gone = card
    ? card.fact === 'deleted' || card.fact === 'not-accepted' || card.fact === 'outside'
    : false
  const language = i18n.locale.startsWith('fr') ? 'fr' : 'en'
  // A new card, a new field: an old error stays with its fact and does not come back later.
  useEffect(() => setEditError(null), [at])
  /**
   * Spec 043: the statement can be corrected in place when written in the person's language (a
   * text shown from the other language would be saved as theirs). A usability fact is corrected in
   * its study: an observation's statement is written in its protocol's language only.
   */
  const editable = (l: InsightLink) =>
    canChange &&
    !switching &&
    l.version !== null &&
    l.source !== 'usability' &&
    !!l.statement?.[language]?.trim() &&
    !(l.fact === 'deleted' || l.fact === 'not-accepted' || l.fact === 'outside')
  /** The statement corrected in place, in the person's language; the other is translated behind. */
  const editStatement = async (l: InsightLink, text: string) => {
    const next = text.trim()
    // Spaces alone change nothing: no edit, no translation (FR-003).
    if (l.version === null || next === l.statement?.[language]?.trim()) return
    setEditError(null)
    try {
      await editFact.mutateAsync({
        factId: l.factId,
        data: { decision: 'edit', version: l.version, statement: { [language]: next } },
      })
    } catch (failure) {
      setEditError({ factId: l.factId, message: errorMessage(i18n, failure) })
      throw failure
    }
    // Saved: a refresh that fails does not turn it into a failure (the next refresh shows it).
    await onChanged().catch(() => undefined)
  }

  const go = (to: number) => onPlace({ ...place, at: cards[to]?.factId ?? null })
  const send = async (
    l: InsightLink,
    decision: 'keep' | 'dismiss' | 'reset',
    restore?: 'counted' | 'suggested',
  ) => {
    setWorking(true)
    try {
      await review.mutateAsync({
        projectId,
        insightId: i.id,
        factId: l.factId,
        data: { version: i.version, decision, ...(restore ? { restore } : {}) },
      })
    } finally {
      await onChanged()
      setWorking(false)
    }
  }
  const decide = (decision: 'keep' | 'dismiss') => {
    if (!card || busy || !canChange) return
    if (decision === 'keep' && gone) return
    const l = card
    // The next card of the filter stays in place: the decided one leaves "To review".
    const next = cards[index + 1] ?? cards[index - 1] ?? null
    void send(l, decision)
      .then(() => {
        setUndo((u) => [
          ...u.slice(-29),
          { factId: l.factId, before: { state: l.state, review: l.review } },
        ])
        // Spec 047: keeping a fact still to decide accepts it in its study too.
        setSaid(
          decision === 'dismiss'
            ? t({ message: 'Dismissed', context: 'fact review' })
            : // Accepted only where the person can decide it, as the card's Accept button.
              l.fact === 'to-decide' && l.studyId && l.version !== null
              ? t`Kept and accepted in its study`
              : t`Kept`,
        )
        onPlace({
          ...place,
          skipped: place.skipped.filter((id) => id !== l.factId),
          at:
            place.filter === 'all'
              ? (cards[index + 1]?.factId ?? l.factId)
              : (next?.factId ?? null),
        })
      })
      .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
      .finally(() => setDrag(0))
  }
  /**
   * Spec 046: choosing the role changes only the role (the server keeps the link's review): the
   * card stays where it is, to keep or dismiss next. A suggestion is kept or dismissed first.
   */
  const changeRole = (role: 'support' | 'counter') => {
    if (!card || busy || !canChange || gone || card.state !== 'counted' || role === card.role)
      return
    const factId = card.factId
    setWorking(true)
    void linkFact
      .mutateAsync({ projectId, insightId: i.id, factId, data: { version: i.version, role } })
      .then(async () => {
        // The link is the person's now: an older undo of this fact could not restore it.
        setUndo((u) => u.filter((d) => d.factId !== factId))
        setSaid(role === 'support' ? t`Now supports` : t`Now goes against`)
        // Saved: a refresh that fails is not a failed change.
        await onChanged().catch(() => undefined)
      })
      .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
      .finally(() => setWorking(false))
  }
  /** Puts the last decision back as the link was before it (FR-008). */
  const back = () => {
    const last = undo.at(-1)
    if (!last || busy || !canChange) return
    const l = i.links.find((x) => x.factId === last.factId)
    if (!l) return
    const before = last.before
    const sent =
      before.state === 'unlinked'
        ? send(l, 'dismiss')
        : before.review === 'kept'
          ? send(l, 'keep')
          : send(
              l,
              'reset',
              l.state === 'unlinked' || before.state === 'suggested'
                ? (before.state as 'counted' | 'suggested')
                : undefined,
            )
    void sent
      .then(() => {
        setUndo((u) => u.slice(0, -1))
        setSaid(t`Undone`)
        onPlace({ ...place, filter: 'all', at: l.factId })
      })
      .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
  }
  // Navigation within the cards of the filter, round the end (spec 041, requester 2026-12-12).
  const next = () => go((index + 1) % Math.max(1, cards.length))
  const previous = () => go((index - 1 + cards.length) % Math.max(1, cards.length))

  // Keys: Right keeps, Left dismisses, Z undoes, Up and Down move between cards (FR-009).
  const keys = useRef({ decide, back, next, previous })
  keys.current = { decide, back, next, previous }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A held key does not decide card after card.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const k = keys.current
      const actions: Record<string, () => void> = {
        ArrowRight: () => k.decide('keep'),
        ArrowLeft: () => k.decide('dismiss'),
        z: k.back,
        Z: k.back,
        ArrowDown: k.next,
        ArrowUp: k.previous,
      }
      const act = actions[e.key]
      if (!act) return
      // Up and Down still scroll the page, or move in the insight list, when focus is elsewhere.
      const here = e.target === document.body || root.current?.contains(e.target as Node)
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !here) return
      e.preventDefault()
      act()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Drag or swipe the card: right keeps, left dismisses (research R8).
  const onDown = (e: PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement
    // A list opened from the card (its role) renders outside it, but its events still bubble here
    // through React: only a press inside the card itself starts a drag.
    if (!e.currentTarget.contains(target)) return
    if (!canChange || busy || target.closest('a,button,[data-no-drag]')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, id: e.pointerId }
    setDragging(true)
  }
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (start.current?.id === e.pointerId) setDrag(e.clientX - start.current.x)
  }
  const onUp = () => {
    if (!start.current) return
    start.current = null
    setDragging(false)
    if (drag > THRESHOLD) decide('keep')
    else if (drag < -THRESHOLD) decide('dismiss')
    else setDrag(0)
  }
  const leaning = drag > 40 ? 'keep' : drag < -40 ? 'dismiss' : null

  const statement = bilingual(i.statement, i.translation).text
  const description = bilingual(i.description, i.translation).text
  return (
    <div ref={root} className="grid gap-4">
      <div aria-live="polite" className="sr-only">
        {said}
      </div>
      {showInsight ? (
        <section aria-label={t`Insight`} className="grid gap-1 rounded-md bg-muted/50 p-3">
          <p className="font-semibold leading-snug">{statement}</p>
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
        </section>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented aria-label={t`Cards`}>
          {(Object.keys(REVIEW_FILTERS) as ReviewFilter[]).map((f) => (
            <SegmentedItem
              key={f}
              pressed={place.filter === f}
              onClick={() => onPlace({ ...place, filter: f, at: null })}
            >
              {i18n._(REVIEW_FILTERS[f])} ({counts[f]})
            </SegmentedItem>
          ))}
        </Segmented>
        <div className="flex items-center gap-2">
          {card ? (
            <span className="text-muted-foreground text-xs tabular-nums">
              {t`Card ${index + 1} / ${cards.length}`}
            </span>
          ) : null}
          <Button size="xs" variant="ghost" onClick={() => setShowInsight(!showInsight)}>
            <EyeIcon aria-hidden />
            {showInsight ? t`Hide the insight` : t`Show the insight`}
          </Button>
        </div>
      </div>

      {ordered.length === 0 ? (
        <p className="rounded-md border border-dashed p-6 text-center text-muted-foreground text-sm">
          {t`No fact is linked to this insight. Link facts from Content.`}
        </p>
      ) : !card ? (
        <div className="grid justify-items-center gap-3 rounded-md border border-dashed p-6 text-center">
          <p className="font-medium">
            {place.filter === 'to-review'
              ? t`All the facts of this insight are reviewed.`
              : t`No fact in this filter.`}
          </p>
          <p className="text-muted-foreground text-sm">
            {t`${counts.kept} kept · ${counts.dismissed} dismissed · ${counts['to-review']} to review`}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {onNext ? (
              <Button size="sm" onClick={onNext}>
                {t`Next insight to review`}
                <ArrowRightIcon aria-hidden />
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="outline"
              onClick={() => onPlace({ ...place, filter: 'all', at: null })}
            >
              {t`See all the facts (${counts.all})`}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Every fact of the insight by its number, in the colour of its review: one click opens it. */}
          <nav aria-label={t`Facts of the insight`} className="-mx-1 scroll-px-1 overflow-x-auto">
            {/* Room inside the scroll box for the current fact's ring, which it would clip. */}
            <ol ref={strip} className="flex w-max gap-1.5 p-1">
              {ordered.map((l, n) => {
                const st = stateOf(l)
                const current = l.factId === card.factId
                return (
                  <li key={l.factId}>
                    <button
                      type="button"
                      data-current={current || undefined}
                      aria-current={current ? 'true' : undefined}
                      aria-label={t`Fact ${n + 1}: ${i18n._(REVIEW_FILTERS[st])}`}
                      onClick={() =>
                        cards.some((x) => x.factId === l.factId)
                          ? onPlace({ ...place, at: l.factId })
                          : onPlace({ ...place, filter: 'all', at: l.factId })
                      }
                      className={`h-8 min-w-8 rounded-md border px-1.5 font-medium text-xs tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${st === 'kept' ? 'border-success/40 bg-polarity-positive' : st === 'dismissed' ? 'border-destructive/40 bg-polarity-negative' : 'bg-card text-muted-foreground hover:border-input'} ${current ? 'ring-2 ring-primary ring-offset-1 ring-offset-background' : ''}`}
                    >
                      {n + 1}
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
          <article
            aria-label={t`Fact ${index + 1} of ${cards.length}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            style={{
              transform: drag ? `translateX(${drag}px) rotate(${drag * 0.03}deg)` : undefined,
              touchAction: 'pan-y',
            }}
            className={`relative grid gap-3 rounded-lg border bg-card p-4 shadow-card motion-safe:transition-transform motion-reduce:transform-none! ${dragging ? 'motion-safe:transition-none' : ''} ${canChange ? 'cursor-grab active:cursor-grabbing' : ''} ${leaning === 'keep' ? 'border-2 border-success' : leaning === 'dismiss' ? 'border-2 border-destructive' : ''}`}
          >
            {leaning ? (
              <span
                aria-hidden
                className={`absolute top-3 ${leaning === 'keep' ? 'left-3' : 'right-3'} z-10`}
              >
                <Badge variant={leaning === 'keep' ? 'success' : 'failure'} className="text-sm">
                  {leaning === 'keep' ? (
                    <HeartIcon aria-hidden className="fill-current text-success" />
                  ) : (
                    <XIcon aria-hidden className="text-destructive" />
                  )}
                  {leaning === 'keep' ? t`Keep` : t({ message: 'Dismiss', context: 'fact review' })}
                </Badge>
              </span>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {canChange && !gone && card.state === 'counted' ? (
                  <span data-no-drag>
                    <Select
                      value={card.role}
                      disabled={busy}
                      onValueChange={(to) => {
                        if (to === 'support' || to === 'counter') changeRole(to)
                      }}
                    >
                      <SelectTrigger aria-label={t`Role of this fact in the insight`} size="sm">
                        <SelectValue>
                          {(v: string) => (v === 'support' ? t`Supports` : t`Goes against`)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="support">{t`Supports`}</SelectItem>
                        <SelectItem value="counter">{t`Goes against`}</SelectItem>
                      </SelectContent>
                    </Select>
                  </span>
                ) : (
                  <Badge variant={card.role === 'support' ? 'secondary' : 'outline'}>
                    {card.role === 'support' ? t`Supports` : t`Goes against`}
                  </Badge>
                )}
                {card.state === 'suggested' ? (
                  <Badge variant="outline">{t`Suggested`}</Badge>
                ) : null}
                {card.fact !== 'accepted' ? (
                  <Badge variant="outline">{i18n._(LINKED_FACTS[card.fact])}</Badge>
                ) : null}
                {card.polarity ? (
                  <Badge variant="ghost">{i18n._(POLARITIES[card.polarity])}</Badge>
                ) : null}
                {stateOf(card) !== 'to-review' ? (
                  <Badge variant={stateOf(card) === 'kept' ? 'success' : 'failure'}>
                    {stateOf(card) === 'kept' ? (
                      <HeartIcon aria-hidden className="fill-current text-success" />
                    ) : (
                      <XIcon aria-hidden className="text-destructive" />
                    )}
                    {i18n._(REVIEW_FILTERS[stateOf(card)])}
                  </Badge>
                ) : null}
              </div>
              <span className="flex items-center gap-2 font-medium text-sm tabular-nums">
                <span className="text-muted-foreground">#{ordered.indexOf(card) + 1}</span>
                {card.participant ??
                  (card.respondents
                    ? t`${card.respondents} respondents`
                    : t`Participant not identified`)}
              </span>
            </div>
            {/* Spec 042 FR-017: the participant's property values, in the study's order. */}
            {card.properties && card.properties.length > 0 ? (
              <ul aria-label={t`Participant properties`} className="flex flex-wrap gap-1.5">
                {card.properties.map((p) => (
                  <li key={p.name}>
                    <Badge variant="outline" className="font-normal">
                      <span className="text-muted-foreground">{p.name}</span> {p.value}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : null}
            {editable(card) && card.statement ? (
              <div data-no-drag>
                <InlineEdit
                  key={card.factId}
                  value={bilingual(card.statement).text}
                  label={t`Statement`}
                  multiline
                  maxLength={200}
                  onSave={(text) => editStatement(card, text)}
                  savedMessage={t`Statement saved`}
                  editHint={t`Ctrl/Cmd + Enter or click away to save, Escape to cancel. The other language is translated after you save.`}
                  error={editError?.factId === card.factId ? editError.message : undefined}
                  renderValue={(v) => (
                    <span className="font-semibold text-lg leading-snug">{v}</span>
                  )}
                />
              </div>
            ) : (
              <p className="select-text font-semibold text-lg leading-snug" data-no-drag>
                {card.statement
                  ? bilingual(card.statement).text
                  : card.fact === 'deleted'
                    ? t`This fact was deleted.`
                    : t`From a study you cannot open`}
              </p>
            )}
            {card.verbatims.length > 0 ? (
              <section aria-label={t`Verbatims`} className="grid gap-2" data-no-drag>
                <h4 className="eyebrow">{t`Verbatims (${card.verbatims.length})`}</h4>
                <ul className="grid max-h-64 gap-2 overflow-y-auto">
                  {card.verbatims.map((v) => (
                    <li
                      key={v.text}
                      className="grid select-text gap-1 rounded-md bg-muted/50 p-3 text-sm"
                    >
                      <blockquote className="italic">“{v.text}”</blockquote>
                      {v.participant ? (
                        <span className="text-muted-foreground text-xs">{v.participant}</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {card.studyId && (card.sessionId || card.source === 'survey') ? (
                <FactSource
                  fact={{
                    studyId: card.studyId,
                    sessionId: card.sessionId,
                    participant: card.participant,
                    respondents: card.respondents,
                    source: card.source,
                  }}
                  projectId={projectId}
                />
              ) : (
                <span />
              )}
              {canChange && card.fact === 'to-decide' && card.studyId && card.version !== null ? (
                <div className="flex gap-1">
                  {(['accept', 'reject'] as const).map((decision) => (
                    <Button
                      key={decision}
                      size="xs"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void decideFact
                          .mutateAsync({
                            studyId: card.studyId as string,
                            factId: card.factId,
                            data: { decision, version: card.version as number },
                          })
                          .then(onChanged)
                          .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
                      }
                    >
                      {decision === 'accept' ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
                      {decision === 'accept' ? t`Accept the fact` : t`Reject the fact`}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          </article>

          {canChange ? (
            <div className="grid justify-items-center gap-3">
              {gone ? null : (
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setMoving('add')}
                  >
                    <PlusIcon aria-hidden />
                    {t`Add to an insight`}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setMoving('transfer')}
                  >
                    <MergeIcon aria-hidden />
                    {t`Transfer to an insight`}
                  </Button>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  disabled={cards.length < 2}
                  onClick={previous}
                  title={t`Previous (Up arrow)`}
                >
                  <ChevronLeftIcon aria-hidden />
                  {t`Previous`}
                </Button>
                <Button
                  size="icon-lg"
                  variant="outline"
                  className="size-14 rounded-full border-destructive/30 bg-card text-destructive hover:border-destructive hover:bg-card hover:text-destructive"
                  aria-label={t({ message: 'Dismiss', context: 'fact review' })}
                  disabled={busy || stateOf(card) === 'dismissed'}
                  onClick={() => decide('dismiss')}
                  title={t`Dismiss (Left arrow)`}
                >
                  <XIcon aria-hidden className="size-6" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="rounded-full"
                  disabled={busy || undo.length === 0}
                  onClick={back}
                  aria-label={t`Undo`}
                  title={t`Undo (Z)`}
                >
                  <Undo2Icon aria-hidden />
                </Button>
                <Button
                  size="icon-lg"
                  variant="outline"
                  className="size-14 rounded-full border-success/30 bg-card text-success hover:border-success hover:bg-card hover:text-success"
                  aria-label={t`Keep`}
                  disabled={busy || gone || stateOf(card) === 'kept'}
                  onClick={() => decide('keep')}
                  title={t`Keep (Right arrow)`}
                >
                  <HeartIcon aria-hidden className="size-6 fill-current" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  disabled={cards.length < 2}
                  onClick={next}
                  title={t`Next (Down arrow)`}
                >
                  {t`Next`}
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
              <p className="text-center text-muted-foreground text-xs">
                {t`Drag the card, or use the keys: ↑ / ↓ navigate · ← dismiss · → keep · Z undo`}
              </p>
              <p className="text-center text-muted-foreground text-xs">
                {t`Keeping a fact still to decide also accepts it in its study, when you can decide there.`}
              </p>
            </div>
          ) : (
            <div className="flex justify-center gap-3">
              <Button size="sm" variant="outline" disabled={cards.length < 2} onClick={previous}>
                <ChevronLeftIcon aria-hidden />
                {t`Previous`}
              </Button>
              <Button size="sm" variant="outline" disabled={cards.length < 2} onClick={next}>
                {t`Next`}
                <ChevronRightIcon aria-hidden />
              </Button>
            </div>
          )}
          {moving ? (
            <MoveFactDialog
              projectId={projectId}
              insightId={i.id}
              insightNumber={number}
              version={i.version}
              link={card}
              mode={moving}
              themeKey={i.theme.key}
              onClose={() => setMoving(null)}
              onStale={async () => {
                setMoving(null)
                await onChanged()
              }}
              onDone={async () => {
                setMoving(null)
                await onChanged()
              }}
            />
          ) : null}
        </>
      )}
    </div>
  )
}
