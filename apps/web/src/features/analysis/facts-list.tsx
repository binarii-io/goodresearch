import {
  type Fact,
  getGetFactsOverviewQueryKey,
  getListFactsQueryKey,
  useAcceptFacts,
  useListFacts,
} from '@goodresearch/api-client'
import { Button } from '@goodresearch/ui/components/button'
import { CheckIcon } from '@goodresearch/ui/components/icons'
import { Skeleton } from '@goodresearch/ui/components/skeleton'
import { useLingui } from '@lingui/react/macro'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../workspace/errors.ts'
import { useCanChange } from '../workspace/read-only.tsx'
import { FactCard } from './fact-card.tsx'
import { FactDialog } from './fact-dialog.tsx'
import { type FactFilters, FactFiltersBar, factsQuery } from './fact-filters.tsx'

/** FR-018: every fact of the study, filtered, decided here or opened in its interview. */
export function FactsList({
  studyId,
  filters,
  onFilters,
  onOpen,
}: {
  studyId: string
  /** Spec 044: shared with the cards. */
  filters: FactFilters
  onFilters: (filters: FactFilters) => void
  onOpen?: (sessionId: string, segmentId: string) => void
}) {
  const { t, i18n } = useLingui()
  const canChange = useCanChange()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Fact | null>(null)
  const list = useListFacts(studyId, factsQuery(filters, page))
  const accept = useAcceptFacts()
  const data = list.data
  const toDecide = data?.facts.filter((f) => f.status === 'proposed') ?? []
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  return (
    <div className="grid gap-4">
      <FactFiltersBar
        filters={filters}
        onChange={(next) => {
          onFilters(next)
          setPage(1)
        }}
        data={data}
        canChange={canChange}
        action={
          canChange && toDecide.length > 0 ? (
            <Button
              className="ml-auto"
              variant="outline"
              disabled={accept.isPending}
              onClick={() =>
                void accept
                  .mutateAsync({
                    studyId,
                    data: { facts: toDecide.map((f) => ({ id: f.id, version: f.version })) },
                  })
                  .then((result) => {
                    if (result.changed > 0)
                      toast.info(t`${result.changed} facts changed meanwhile: check them again.`)
                    return Promise.all([
                      queryClient.invalidateQueries({ queryKey: getListFactsQueryKey(studyId) }),
                      queryClient.invalidateQueries({
                        queryKey: getGetFactsOverviewQueryKey(studyId),
                      }),
                    ])
                  })
                  .catch((failure: unknown) => toast.error(errorMessage(i18n, failure)))
              }
            >
              <CheckIcon aria-hidden />
              {t`Accept all shown (${toDecide.length})`}
            </Button>
          ) : null
        }
      />
      {data?.verbatimsHidden ? (
        <p className="text-muted-foreground text-sm">{t`Verbatims are hidden: this study is not anonymised, so they could hold names that stay with its team.`}</p>
      ) : null}
      {!data ? (
        <Skeleton className="h-40 w-full" />
      ) : data.facts.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t`No fact here.`}</p>
      ) : (
        <ul className="grid gap-3">
          {data.facts.map((f) => (
            <li key={f.id}>
              <FactCard
                studyId={studyId}
                fact={f}
                showInterview
                {...(onOpen
                  ? { onVerbatim: (segmentId: string) => onOpen(f.sessionId, segmentId) }
                  : {})}
                onEdit={() => setEditing(f)}
              />
            </li>
          ))}
        </ul>
      )}
      {data && pages > 1 ? (
        <nav className="flex items-center gap-2" aria-label={t`Pages`}>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t`Previous`}
          </Button>
          <span className="text-sm">{t`Page ${page} of ${pages}`}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            {t`Next`}
          </Button>
        </nav>
      ) : null}
      {editing ? (
        <FactDialog
          key={editing.id}
          studyId={studyId}
          sessionId={editing.sessionId}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          fact={editing}
          themes={data?.themes ?? []}
        />
      ) : null}
    </div>
  )
}
