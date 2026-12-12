import {
  type StudyClassification,
  useListPersonProperties,
  useRenamePersonProperty,
  useSetStudyProperties,
} from '@goodresearch/api-client'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@goodresearch/ui/components/alert-dialog'
import { Button } from '@goodresearch/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@goodresearch/ui/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@goodresearch/ui/components/dropdown-menu'
import { EllipsisIcon } from '@goodresearch/ui/components/icons'
import { Input } from '@goodresearch/ui/components/input'
import { Label } from '@goodresearch/ui/components/label'
import { useLingui } from '@lingui/react/macro'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../workspace/errors.ts'
import { useMe } from '../workspace/me.ts'
import { useRefreshClassification } from './use-classification.ts'

/**
 * Spec 042 US1: a property's column header with its menu: move left or right, remove from the
 * study (its values in this study go, after a confirmation), rename for admins (FR-013).
 */
export function PropertyHeader({
  studyId,
  classification,
  property,
}: {
  studyId: string
  classification: StudyClassification
  property: { id: string; name: string }
}) {
  const { t, i18n } = useLingui()
  const me = useMe()
  const ids = classification.properties.map((p) => p.id)
  const at = ids.indexOf(property.id)
  const setProperties = useSetStudyProperties()
  const rename = useRenamePersonProperty()
  const refresh = useRefreshClassification(studyId)
  const [removing, setRemoving] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(property.name)
  const nameId = useId()
  // The version a rename is checked against comes from the shared list.
  const listed = useListPersonProperties({}, { query: { enabled: renaming } })
  const people = Object.values(classification.people).filter((v) => v[property.id]).length
  const fail = (failure: unknown) => toast.error(errorMessage(i18n, failure))

  const save = (propertyIds: string[]) =>
    void setProperties
      .mutateAsync({ studyId, data: { version: classification.version, propertyIds } })
      .then(refresh)
      .catch(fail)
  const move = (by: -1 | 1) => {
    const next = [...ids]
    const other = next[at + by]
    if (other === undefined) return
    next[at + by] = property.id
    next[at] = other
    save(next)
  }

  return (
    <span className="inline-flex items-center gap-1">
      {property.name}
      {classification.canChange ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t`Actions on the property ${property.name}`}
              />
            }
          >
            <EllipsisIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            <DropdownMenuItem disabled={at <= 0} onClick={() => move(-1)}>
              {t`Move left`}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={at >= ids.length - 1} onClick={() => move(1)}>
              {t`Move right`}
            </DropdownMenuItem>
            {me.role === 'admin' ? (
              <DropdownMenuItem
                onClick={() => {
                  setName(property.name)
                  setRenaming(true)
                }}
              >
                {t`Rename in the whole app`}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onClick={() => setRemoving(true)}>
              {t`Remove from this study`}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t`Remove “${property.name}” from this study?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {people === 0
                ? t`Nobody has a value for it in this study. It stays in the app for other studies.`
                : people === 1
                  ? t`1 person has a value for it: that value goes. It stays in the app for other studies.`
                  : t`${people} people have a value for it: their values go. It stays in the app for other studies.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`Cancel`}</AlertDialogCancel>
            <AlertDialogAction onClick={() => save(ids.filter((id) => id !== property.id))}>
              {t`Remove`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={renaming} onOpenChange={setRenaming}>
        <DialogContent closeLabel={t`Close`}>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              const version = listed.data?.properties.find((p) => p.id === property.id)?.version
              if (version === undefined) return
              void rename
                .mutateAsync({ propertyId: property.id, data: { name, version } })
                .then(refresh)
                .then(() => setRenaming(false))
                .catch(fail)
            }}
          >
            <DialogHeader>
              <DialogTitle>{t`Rename the property in the whole app`}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor={nameId}>{t`Property name`}</Label>
              <Input
                id={nameId}
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
              <p className="text-muted-foreground text-sm">{t`Every study using it shows the new name.`}</p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={!name.trim() || rename.isPending || !listed.data}>
                {t`Rename`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </span>
  )
}
