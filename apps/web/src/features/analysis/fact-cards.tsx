import {
  type Fact,
  getGetFactsOverviewQueryKey,
  getGetInterviewFactsQueryKey,
  getListFactsQueryKey,
  useDecideFact,
  useListFacts,
} from '@goodresearch/api-client'
import { Badge } from '@goodresearch/ui/components/badge'
import { Button } from '@goodresearch/ui/components/button'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  Undo2Icon,
  XIcon,
} from '@goodresearch/ui/components/icons'
import { InlineEdit } from '@goodresearch/ui/components/inline-edit'
import { Skeleton } from '@goodresearch/ui/components/skeleton'
import { useLingui } from '@lingui/react/macro'
import { useQueryClient } from '@tanstack/react-query'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { FactStatusBadge } from '../facts/fact-status.tsx'
import { errorMessage } from '../workspace/errors.ts'
import { useCanChange } from '../workspace/read-only.tsx'
import { useStatement } from './fact-card.tsx'
import { type FactFilters, FactFiltersBar, factsQuery } from './fact-filters.tsx'
import { POLARITIES, TONE_FILLS } from './labels.ts'

/** Beyond this many pixels a drag decides; under it the card comes back (spec 041 R8). */
const THRESHOLD = 120

type Before = 'to-decide' | 'accepted' | 'rejected'
/** One decision of the visit: the fact's status before it, and its version after (R2). */
type Decision = { factId: string; sessionId: string; before: Before; version: number }

const beforeOf = (f: Fact): Before =>
  f.status === 'proposed' ? 'to-decide' : f.status === 'rejected' ? 'rejected' : 'accepted'

/** A key typed in a field, a dialog or a menu is the field's, never a decision (FR-010). */
const typing = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return true
  // Arrows on a tab, a select or a radio move there, never decide (review of PR #64).
  return !!target.closest(
    '[role=dialog],[role=menu],[role=listbox],[role=alertdialog],[role=tab],[role=combobox],[role=radio]',
  )
}

/**
 * Spec 044: the facts of an interview study one card at a time, decided with the study's own
 * decisions (accept, reject, undo), by buttons, keys or drag; the statement corrected in place.
 */
export function FactCards({
  studyId,
  filters,
  onFilters,
  counts,
  onOpen,
}: {
  studyId: string
  filters: FactFilters
  onFilters: (filters: FactFilters) => void
  /** The study's facts to decide and decided, for the end of the cards (none for a reader). */
  counts?: { toDecide: number; accepted: number; rejected: number } | undefined
  onOpen?: (sessionId: string, segmentId: string) => void
}) {
  const { t, i18n } = useLingui()
  const canChange = useCanChange()
  const statementOf = useStatement()
  const queryClient = useQueryClient()
  const decideFact = useDecideFact()
  const [page, setPage] = useState(1)
  // The card's place in its page; -1 is the page's last card, once it has loaded.
  const [index, setIndex] = useState(0)
  // After an undo, the card to show again once the page holds it.
  const [want, setWant] = useState<string | null>(null)
  const [undo, setUndo] = useState<Decision[]>([])
  const [said, setSaid] = useState('')
  const [drag, setDrag] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [working, setWorking] = useState(false)
  const [editError, setEditError] = useState<{ factId: string; message: string } | null>(null)
  const start = useRef<{ x: number; id: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const list = useListFacts(studyId, factsQuery(filters, page))
  const data = list.data
  const facts = data?.facts ?? []
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const at =
    facts.length === 0 ? 0 : index < 0 ? facts.length - 1 : Math.min(index, facts.length - 1)
  const card = facts[at] ?? null
  const position = data ? (page - 1) * data.pageSize + at + 1 : 0
  const busy = working || decideFact.isPending || list.isFetching
  const language = i18n.locale.startsWith('fr') ? 'fr' : 'en'

  // The last page emptied by decisions: the one before it.
  useEffect(() => {
    if (data && data.facts.length === 0 && page > 1) setPage(page - 1)
  }, [data, page])
  // An undone fact comes back: its card shows again when its page holds it.
  useEffect(() => {
    if (!want || !data) return
    const found = data.facts.findIndex((f) => f.id === want)
    if (found >= 0) setIndex(found)
    setWant(null)
  }, [want, data])

  const refresh = (sessionId: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: getListFactsQueryKey(studyId) }),
      queryClient.invalidateQueries({ queryKey: getGetFactsOverviewQueryKey(studyId) }),
      queryClient.invalidateQueries({
        queryKey: getGetInterviewFactsQueryKey(studyId, sessionId),
      }),
    ])
  const send = async (
    f: { id: string; sessionId: string },
    decision: 'accept' | 'reject' | 'reopen',
    version: number,
  ) => {
    setWorking(true)
    try {
      await decideFact.mutateAsync({ studyId, factId: f.id, data: { decision, version } })
    } finally {
      await refresh(f.sessionId).catch(() => undefined)
      setWorking(false)
    }
  }

  const next = () => {
    if (!data || working) return
    if (at + 1 < facts.length) setIndex(at + 1)
    else {
      setPage(page < pages ? page + 1 : 1)
      setIndex(0)
    }
  }
  const previous = () => {
    if (!data || working) return
    if (at > 0) setIndex(at - 1)
    else if (pages > 1) {
      setPage(page > 1 ? page - 1 : pages)
      setIndex(-1)
    } else setIndex(facts.length - 1)
  }
  /** The fact's later version on every older decision of it, so their undo is not refused. */
  const moved = (factId: string, version: number) => (u: Decision[]) =>
    u.map((d) => (d.factId === factId ? { ...d, version } : d))
  const decide = (decision: 'accept' | 'reject') => {
    const status = card ? beforeOf(card) : null
    if (
      !card ||
      busy ||
      !canChange ||
      (decision === 'accept' && status === 'accepted') ||
      (decision === 'reject' && status === 'rejected')
    ) {
      // Nothing to do: a dragged card comes back.
      setDrag(0)
      return
    }
    const f = card
    void send(f, decision, f.version)
      .then(() => {
        setUndo((u) => [
          ...moved(f.id, f.version + 1)(u).slice(-29),
          {
            factId: f.id,
            sessionId: f.sessionId,
            before: status ?? 'to-decide',
            version: f.version + 1,
          },
        ])
        setSaid(decision === 'accept' ? t`Accepted` : t`Rejected`)
        // A decided fact leaves a status filter: the next one takes its place.
        if (filters.status === 'all') next()
      })
      .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
      .finally(() => setDrag(0))
  }
  /** Puts the last decision back (FR-006): to decide, accepted or rejected. */
  const back = () => {
    const last = undo.at(-1)
    if (!last || busy || !canChange) return
    const version = facts.find((f) => f.id === last.factId)?.version ?? last.version
    const decision =
      last.before === 'to-decide' ? 'reopen' : last.before === 'accepted' ? 'accept' : 'reject'
    void send({ id: last.factId, sessionId: last.sessionId }, decision, version)
      .then(() => {
        setUndo((u) => moved(last.factId, version + 1)(u.slice(0, -1)))
        setSaid(t`Undone`)
        setWant(last.factId)
      })
      .catch((failure: unknown) => {
        // A refused undo (the fact changed meanwhile) leaves the stack: older ones stay undoable.
        setUndo((u) => u.slice(0, -1))
        toast.error(errorMessage(i18n, failure))
      })
  }

  /** The statement corrected in place, in the person's language; the other is translated behind. */
  const editStatement = async (f: Fact, text: string) => {
    const changed = text.trim()
    if (changed === f.statement[language].trim()) return
    setEditError(null)
    try {
      await decideFact.mutateAsync({
        studyId,
        factId: f.id,
        data: { decision: 'edit', version: f.version, statement: { [language]: changed } },
      })
    } catch (failure) {
      setEditError({ factId: f.id, message: errorMessage(i18n, failure) })
      throw failure
    }
    await refresh(f.sessionId).catch(() => undefined)
  }

  // Keys: Right accepts, Left rejects, Z undoes, Up and Down move between cards (FR-010).
  const keys = useRef({ decide, back, next, previous, canChange })
  keys.current = { decide, back, next, previous, canChange }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const k = keys.current
      const actions: Record<string, () => void> = {
        ArrowRight: () => k.decide('accept'),
        ArrowLeft: () => k.decide('reject'),
        z: k.back,
        Z: k.back,
        ArrowDown: k.next,
        ArrowUp: k.previous,
      }
      const act = actions[e.key]
      // A reader only moves between cards: Left, Right and Z stay the page's.
      if (!act || (!k.canChange && e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
      // Up and Down still scroll the page when the focus is elsewhere.
      const here = e.target === document.body || root.current?.contains(e.target as Node)
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !here) return
      e.preventDefault()
      act()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Drag or swipe the card: right accepts, left rejects.
  const onDown = (e: PointerEvent<HTMLElement>) => {
    if (!canChange || busy || (e.target as HTMLElement).closest('a,button,[data-no-drag]')) return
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
    if (drag > THRESHOLD) decide('accept')
    else if (drag < -THRESHOLD) decide('reject')
    else setDrag(0)
  }
  const leaning = drag > 40 ? 'accept' : drag < -40 ? 'reject' : null
  const status = card ? beforeOf(card) : null

  return (
    <div ref={root} className="grid gap-4">
      <div aria-live="polite" className="sr-only">
        {said}
      </div>
      <FactFiltersBar
        filters={filters}
        onChange={(changed) => {
          onFilters(changed)
          setPage(1)
          setIndex(0)
        }}
        data={data}
        canChange={canChange}
        action={
          card ? (
            <span className="ml-auto text-muted-foreground text-xs tabular-nums">
              {t`Card ${position} / ${data?.total ?? 0}`}
            </span>
          ) : null
        }
      />
      {data?.verbatimsHidden ? (
        <p className="text-muted-foreground text-sm">{t`Verbatims are hidden: this study is not anonymised, so they could hold names that stay with its team.`}</p>
      ) : null}
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : !card ? (
        <div className="grid justify-items-center gap-3 rounded-md border border-dashed p-6 text-center">
          <p className="font-medium">{t`No fact left in this filter.`}</p>
          {counts ? (
            <p className="text-muted-foreground text-sm">
              {t({
                message: `${counts.toDecide} to decide · ${counts.accepted} accepted · ${counts.rejected} rejected`,
                context: 'facts',
              })}
            </p>
          ) : null}
          {canChange && undo.length > 0 ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={back}>
              <Undo2Icon aria-hidden />
              {t`Undo`}
            </Button>
          ) : null}
          {filters.status !== 'all' ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onFilters({ ...filters, status: 'all' })
                setPage(1)
                setIndex(0)
              }}
            >
              {t`See all the facts`}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <article
            aria-label={t`Fact ${position} of ${data.total}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            style={{
              transform: drag ? `translateX(${drag}px) rotate(${drag * 0.03}deg)` : undefined,
              touchAction: 'pan-y',
            }}
            className={`relative grid gap-3 rounded-lg border bg-card p-4 shadow-card motion-safe:transition-transform motion-reduce:transform-none! ${dragging ? 'motion-safe:transition-none' : ''} ${canChange ? 'cursor-grab active:cursor-grabbing' : ''} ${leaning === 'accept' ? 'border-2 border-success' : leaning === 'reject' ? 'border-2 border-destructive' : ''}`}
          >
            {leaning ? (
              <span
                aria-hidden
                className={`absolute top-3 ${leaning === 'accept' ? 'left-3' : 'right-3'} z-10`}
              >
                <Badge variant={leaning === 'accept' ? 'success' : 'failure'} className="text-sm">
                  {leaning === 'accept' ? (
                    <HeartIcon aria-hidden className="fill-current text-success" />
                  ) : (
                    <XIcon aria-hidden className="text-destructive" />
                  )}
                  {leaning === 'accept' ? t`Accept` : t`Reject`}
                </Badge>
              </span>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <FactStatusBadge status={card.status} />
                <Badge
                  variant="outline"
                  className={`border-transparent text-foreground ${TONE_FILLS[card.polarity]}`}
                >
                  {i18n._(POLARITIES[card.polarity])}
                </Badge>
                <Badge variant="ghost">{card.theme ? card.theme.title : t`Other`}</Badge>
              </div>
              <span className="flex flex-wrap items-center gap-2 font-medium text-sm">
                {card.participants.join(', ')}
                <span className="text-muted-foreground text-xs">
                  {card.interviewNumber
                    ? t`Interview ${card.interviewNumber}`
                    : card.interviewTitle}
                </span>
              </span>
            </div>
            <Statement
              fact={card}
              editable={canChange && !!card.statement[language].trim()}
              text={statementOf(card)}
              error={editError?.factId === card.id ? editError.message : undefined}
              onSave={(text) => editStatement(card, text)}
            />
            {card.verbatims.length > 0 ? (
              <section aria-label={t`Verbatims`} className="grid gap-2" data-no-drag>
                <h4 className="eyebrow">{t`Verbatims (${card.verbatims.length})`}</h4>
                <ul className="grid max-h-64 gap-2 overflow-y-auto">
                  {card.verbatims.map((v) => {
                    const quote = (
                      <>
                        <span className="italic">« {v.text} »</span>
                        {v.lost ? ` ${t`(no longer in the text)`}` : ''}
                        {v.participant ? (
                          <span className="block text-muted-foreground text-xs not-italic">
                            {v.participant}
                          </span>
                        ) : null}
                      </>
                    )
                    return (
                      <li key={v.id} className="rounded-md bg-muted/50 text-sm">
                        {onOpen ? (
                          <button
                            type="button"
                            className="block w-full cursor-pointer select-text p-3 text-left hover:bg-muted"
                            onClick={() => onOpen(card.sessionId, v.segmentId)}
                          >
                            {quote}
                          </button>
                        ) : (
                          <span className="block select-text p-3">{quote}</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ) : null}
          </article>

          <div className="grid justify-items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                disabled={data.total < 2}
                onClick={previous}
                title={t`Previous (Up arrow)`}
              >
                <ChevronLeftIcon aria-hidden />
                {t`Previous`}
              </Button>
              {canChange ? (
                <>
                  <Button
                    size="icon-lg"
                    variant="outline"
                    className="size-14 rounded-full border-destructive/30 bg-card text-destructive hover:border-destructive hover:bg-card hover:text-destructive"
                    aria-label={t`Reject`}
                    disabled={busy || status === 'rejected'}
                    onClick={() => decide('reject')}
                    title={t`Reject (Left arrow)`}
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
                    aria-label={t`Accept`}
                    disabled={busy || status === 'accepted'}
                    onClick={() => decide('accept')}
                    title={t`Accept (Right arrow)`}
                  >
                    <HeartIcon aria-hidden className="size-6 fill-current" />
                  </Button>
                </>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                disabled={data.total < 2}
                onClick={next}
                title={t`Next (Down arrow)`}
              >
                {t`Next`}
                <ChevronRightIcon aria-hidden />
              </Button>
            </div>
            {canChange ? (
              <p className="text-center text-muted-foreground text-xs">
                {t`Drag the card, or use the keys: ↑ / ↓ navigate · ← reject · → accept · Z undo`}
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}

/** The card's statement: corrected in place by the team (spec 043), plain text otherwise. */
function Statement({
  fact,
  editable,
  text,
  error,
  onSave,
}: {
  fact: Fact
  editable: boolean
  text: { text: string; note: string | null }
  error: string | undefined
  onSave: (text: string) => Promise<void>
}) {
  const { t } = useLingui()
  return (
    <div className="grid gap-1" data-no-drag>
      {editable ? (
        <InlineEdit
          key={fact.id}
          value={text.text}
          label={t`Statement`}
          multiline
          maxLength={200}
          onSave={onSave}
          savedMessage={t`Statement saved`}
          editHint={t`Ctrl/Cmd + Enter or click away to save, Escape to cancel. The other language is translated after you save.`}
          error={error}
          renderValue={(v) => <span className="font-semibold text-lg leading-snug">{v}</span>}
        />
      ) : (
        <p className="select-text font-semibold text-lg leading-snug">{text.text}</p>
      )}
      {text.note ? <p className="text-muted-foreground text-xs">{text.note}</p> : null}
    </div>
  )
}
