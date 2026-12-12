import {
  ApiError,
  type InsightLink,
  useGetInsights,
  useMoveInsightFact,
  useReviewInsightFact,
} from '@goodresearch/api-client'
import { fold } from '@goodresearch/shared'
import { Badge } from '@goodresearch/ui/components/badge'
import { Button } from '@goodresearch/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@goodresearch/ui/components/dialog'
import { ArrowRightIcon, PlusIcon } from '@goodresearch/ui/components/icons'
import { Input } from '@goodresearch/ui/components/input'
import { Label } from '@goodresearch/ui/components/label'
import { Skeleton } from '@goodresearch/ui/components/skeleton'
import { useLingui } from '@lingui/react/macro'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../workspace/errors.ts'
import { PolarityBadge, useBilingual } from './insight-card.tsx'
import { INSIGHT_STATUSES } from './labels.ts'
import { NewInsightDialog } from './new-insight-dialog.tsx'

/**
 * Spec 041 FR-012 to FR-017: transfer a fact to another insight of the project (it leaves this
 * one) or add it there too; the target is found by number, theme or words, or created.
 */
export function MoveFactDialog({
  projectId,
  insightId,
  insightNumber,
  version,
  link,
  mode,
  themeKey,
  onClose,
  onStale,
  onDone,
}: {
  projectId: string
  insightId: string
  insightNumber: number | null
  version: number
  link: InsightLink
  mode: 'transfer' | 'add'
  themeKey: string
  onClose: () => void
  /** The insight changed meanwhile: close and show it as it is now (FR-022). */
  onStale: () => Promise<void>
  onDone: (target: { id: string; number: number | null }) => Promise<void>
}) {
  const { t, i18n } = useLingui()
  const bilingual = useBilingual()
  const searchId = useId()
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  // Every insight of the project, as the tab reads them without filter.
  const all = useGetInsights(projectId, {})
  const move = useMoveInsightFact()
  const review = useReviewInsightFact()
  const statement = link.statement ? bilingual(link.statement).text : ''
  const query = fold(q.trim().replace(/^#/, ''))
  const targets = (all.data?.insights ?? []).filter((x) => x.id !== insightId)
  const shown = query
    ? targets.filter(
        (x) =>
          String(x.number) === query ||
          fold(x.theme.title ?? t`Other`).includes(query) ||
          fold(bilingual(x.statement, x.translation).text).includes(query),
      )
    : targets

  const finish = async (target: { id: string; number: number | null }, here: string) => {
    const n = target.number
    const where = n === null ? t`the new insight` : t`insight #${n}`
    if (here === 'done')
      toast.success(
        mode === 'transfer' ? t`Fact transferred to ${where}` : t`Fact added to ${where}`,
      )
    else
      toast.warning(
        here === 'needs-support'
          ? t`Fact added to ${where}, but it stays here: this insight needs at least one supporting fact.`
          : t`Fact added to ${where}, but it stays here: this insight changed meanwhile.`,
      )
    await onDone(target)
  }
  const choose = (target: { id: string; number: number }) =>
    void move
      .mutateAsync({
        projectId,
        insightId,
        factId: link.factId,
        data: { version, to: target.id, keepHere: mode === 'add' },
      })
      .then((r) => finish(target, r.here))
      .catch(async (failure: unknown) => {
        toast.error(errorMessage(i18n, failure))
        if (failure instanceof ApiError && failure.code === 'VERSION_CONFLICT') await onStale()
      })

  return (
    <>
      <Dialog open={!creating} onOpenChange={(open) => (open ? undefined : onClose())}>
        <DialogContent
          closeLabel={t`Close`}
          className="max-h-[85vh] grid-rows-[auto_auto_auto_1fr] sm:max-w-2xl"
        >
          <DialogHeader>
            <DialogTitle>
              {mode === 'transfer'
                ? t`Transfer this fact to an insight`
                : t`Add this fact to an insight`}
            </DialogTitle>
            <DialogDescription>
              {mode === 'transfer'
                ? t`It leaves insight #${insightNumber ?? ''} and is kept, as support, in the insight you choose.`
                : t`It stays in insight #${insightNumber ?? ''} and is also kept, as support, in the insight you choose.`}
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-md bg-muted/50 p-3 text-sm">
            {link.participant ? (
              <span className="mr-2 font-medium tabular-nums">{link.participant}</span>
            ) : null}
            {statement}
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid flex-1 gap-1">
              <Label htmlFor={searchId}>{t`Search an insight`}</Label>
              <Input
                id={searchId}
                value={q}
                placeholder={t`#3, a theme, words…`}
                onChange={(e) => setQ(e.target.value)}
                autoFocus
              />
            </div>
            <Button variant="outline" onClick={() => setCreating(true)}>
              <PlusIcon aria-hidden />
              {t`Create an insight`}
            </Button>
          </div>
          <div className="min-h-0 overflow-y-auto">
            {all.isPending ? (
              <Skeleton className="h-32 w-full" />
            ) : shown.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t`No insight matches.`}</p>
            ) : (
              <ul className="grid gap-2">
                {shown.map((x) => {
                  const holds = link.alsoIn.includes(x.id)
                  return (
                    <li key={x.id}>
                      <button
                        type="button"
                        disabled={move.isPending || review.isPending}
                        onClick={() => choose({ id: x.id, number: x.number })}
                        className="grid w-full gap-1.5 rounded-md border bg-card p-3 text-left hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                      >
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-sm tabular-nums">#{x.number}</span>
                          <PolarityBadge polarity={x.polarity} />
                          {x.status === 'rejected' ? (
                            <Badge variant="outline">{i18n._(INSIGHT_STATUSES.rejected)}</Badge>
                          ) : null}
                          {holds ? (
                            <Badge variant="secondary">{t`Already holds this fact`}</Badge>
                          ) : null}
                          <span className="text-muted-foreground text-xs">
                            {x.theme.title ?? t`Other`}
                          </span>
                        </span>
                        <span className="flex items-start justify-between gap-3">
                          <span className="text-sm">
                            {bilingual(x.statement, x.translation).text}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-sm">
                            {mode === 'transfer' ? t`Transfer` : t`Add`}
                            <ArrowRightIcon aria-hidden className="size-3.5" />
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <NewInsightDialog
        projectId={projectId}
        open={creating}
        onOpenChange={(open) => {
          if (!open) setCreating(false)
        }}
        themes={all.data?.themes ?? []}
        initialSupport={link.factId}
        initialTheme={themeKey}
        onCreated={async (created) => {
          setCreating(false)
          // FR-016: the new insight holds the fact; a transfer then lets it go here, an addition keeps it.
          if (mode === 'transfer')
            await review
              .mutateAsync({
                projectId,
                insightId,
                factId: link.factId,
                data: { version, decision: 'dismiss' },
              })
              .then(() => finish({ id: created, number: null }, 'done'))
              .catch((failure: unknown) =>
                finish(
                  { id: created, number: null },
                  failure instanceof ApiError && failure.code === 'INSIGHT_NEEDS_SUPPORT'
                    ? 'needs-support'
                    : 'changed',
                ),
              )
          // FR-013: an addition keeps the fact here too.
          else
            await review
              .mutateAsync({
                projectId,
                insightId,
                factId: link.factId,
                data: { version, decision: 'keep' },
              })
              .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
              .then(() => finish({ id: created, number: null }, 'done'))
        }}
      />
    </>
  )
}
