import {
  type StudyClassification,
  useCreatePersonProperty,
  useDeletePersonProperty,
  useListPersonProperties,
  useSetStudyProperties,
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
import { CheckIcon, PlusIcon, Trash2Icon } from '@goodresearch/ui/components/icons'
import { Input } from '@goodresearch/ui/components/input'
import { Label } from '@goodresearch/ui/components/label'
import { Skeleton } from '@goodresearch/ui/components/skeleton'
import { useLingui } from '@lingui/react/macro'
import { useDeferredValue, useId, useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../workspace/errors.ts'
import { useRefreshClassification } from './use-classification.ts'

/** The fold that makes two names one property (research R2), as the server applies it. */
const keyOf = (name: string) =>
  fold(name)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/**
 * Spec 042 US1: add a property to a study, from the app's shared list (close names first,
 * "Already exists") or by creating one; admins delete a property no study uses (FR-013).
 */
export function AddPropertyDialog({
  studyId,
  classification,
  open,
  onOpenChange,
}: {
  studyId: string
  classification: StudyClassification
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t, i18n } = useLingui()
  const searchId = useId()
  const [q, setQ] = useState('')
  const query = useDeferredValue(q.trim())
  const list = useListPersonProperties(query ? { q: query } : {}, { query: { enabled: open } })
  const create = useCreatePersonProperty()
  const setProperties = useSetStudyProperties()
  const remove = useDeletePersonProperty()
  const refresh = useRefreshClassification(studyId)
  const inStudy = new Set(classification.properties.map((p) => p.id))
  const properties = list.data?.properties ?? []
  const exact = properties.some((p) => keyOf(p.name) === keyOf(q))
  const busy = create.isPending || setProperties.isPending || remove.isPending
  const full = classification.properties.length >= 20

  const add = async (property: { id: string; name: string }) => {
    await setProperties.mutateAsync({
      studyId,
      data: {
        version: classification.version,
        propertyIds: [...classification.properties.map((p) => p.id), property.id],
      },
    })
    await refresh()
    toast.success(t`Property “${property.name}” added to this study`)
    setQ('')
    onOpenChange(false)
  }
  const fail = (failure: unknown) => toast.error(errorMessage(i18n, failure))
  const choose = (property: { id: string; name: string }) => void add(property).catch(fail)
  const createNew = () =>
    void create
      .mutateAsync({ data: { name: q } })
      .then((made) => add(made))
      .catch(fail)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t`Close`}
        className="max-h-[85vh] grid-rows-[auto_auto_1fr_auto] sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{t`Add a property`}</DialogTitle>
          <DialogDescription>
            {t`A property classifies the people of this study (a department, a job…). Pick one that already exists so every study writes it the same way; create one only when none fits.`}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-1">
          <Label htmlFor={searchId}>{t`Property name`}</Label>
          <Input
            id={searchId}
            value={q}
            maxLength={60}
            placeholder={t`Department, job, site…`}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !q.trim() || busy || full) return
              e.preventDefault()
              const same = properties.find((p) => keyOf(p.name) === keyOf(q))
              if (same && !inStudy.has(same.id)) choose(same)
              else if (!same) createNew()
            }}
            autoFocus
          />
          {full ? (
            <p className="text-destructive text-sm">{t`This study has 20 properties, the most it can hold.`}</p>
          ) : null}
        </div>
        <div className="min-h-0 overflow-y-auto">
          {list.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : properties.length === 0 && !q.trim() ? (
            <p className="text-muted-foreground text-sm">{t`No property yet in the app.`}</p>
          ) : (
            <ul aria-label={t`Properties of the app`} className="grid gap-1.5">
              {properties.map((p) => {
                const here = inStudy.has(p.id)
                return (
                  <li key={p.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={here || busy || full}
                      onClick={() => choose(p)}
                      className="flex flex-1 flex-wrap items-center gap-2 rounded-md border bg-card px-3 py-2 text-left text-sm hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                    >
                      <span className="font-medium">{p.name}</span>
                      {p.close && q.trim() ? (
                        <Badge variant="secondary">{t`Already exists`}</Badge>
                      ) : null}
                      <span className="text-muted-foreground text-xs">
                        {p.studies === 1 ? t`Used by 1 study` : t`Used by ${p.studies} studies`}
                      </span>
                      {here ? (
                        <span className="ml-auto inline-flex items-center gap-1 text-muted-foreground text-xs">
                          <CheckIcon aria-hidden className="size-3.5" />
                          {t`In this study`}
                        </span>
                      ) : null}
                    </button>
                    {list.data?.canManage && p.studies === 0 ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t`Delete the property ${p.name}`}
                        disabled={busy}
                        onClick={() =>
                          void remove.mutateAsync({ propertyId: p.id }).then(refresh).catch(fail)
                        }
                      >
                        <Trash2Icon aria-hidden />
                      </Button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {q.trim() && !exact ? (
          <Button variant="outline" disabled={busy || full} onClick={createNew}>
            <PlusIcon aria-hidden />
            {t`Create “${q.trim()}”`}
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
