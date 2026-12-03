import { exportDebrief } from '@goodresearch/api-client'
import { Button } from '@goodresearch/ui/components/button'
import { Checkbox } from '@goodresearch/ui/components/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@goodresearch/ui/components/dialog'
import { FileJsonIcon, LoaderCircleIcon } from '@goodresearch/ui/components/icons'
import { Label } from '@goodresearch/ui/components/label'
import { RadioGroup, RadioGroupItem } from '@goodresearch/ui/components/radio-group'
import { useLingui } from '@lingui/react/macro'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { downloadText, slug } from '../preparation/download.ts'
import { errorMessage } from '../workspace/errors.ts'

const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * Spec 040: the debrief's data as a JSON file for an agent, the same from the project header
 * and the Debrief tab; only the starting options differ.
 */
export function ExportDebriefButton({
  projectId,
  projectName,
  language,
  withProposed,
}: {
  projectId: string
  projectName: string
  language: 'en' | 'fr'
  withProposed: boolean
}) {
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FileJsonIcon aria-hidden />
        {t`Export (JSON)`}
      </Button>
      {open ? (
        <ExportDebriefDialog
          projectId={projectId}
          projectName={projectName}
          language={language}
          withProposed={withProposed}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  )
}

function ExportDebriefDialog({
  projectId,
  projectName,
  onOpenChange,
  ...initial
}: {
  projectId: string
  projectName: string
  language: 'en' | 'fr'
  withProposed: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t, i18n } = useLingui()
  const id = useId()
  const [language, setLanguage] = useState(initial.language)
  const [withProposed, setWithProposed] = useState(initial.withProposed)
  const [withFacts, setWithFacts] = useState(true)
  const [pending, setPending] = useState(false)
  const run = async () => {
    setPending(true)
    try {
      const data = await exportDebrief(projectId, {
        language,
        withProposed: withProposed ? 'true' : 'false',
        withFacts: withFacts ? 'true' : 'false',
      })
      // The app keeps no copy: the browser saves the file (spec 040).
      downloadText(
        `${slug(projectName)}-debrief-${localDay(new Date())}.json`,
        `${JSON.stringify(data, null, 2)}\n`,
        'application/json',
      )
      onOpenChange(false)
      toast.success(t`Debrief data exported`)
    } catch (failure) {
      toast.error(errorMessage(i18n, failure))
    } finally {
      setPending(false)
    }
  }
  return (
    // Closing while the file is read would still save it: wait for the answer.
    <Dialog open onOpenChange={(next) => (pending ? undefined : onOpenChange(next))}>
      <DialogContent closeLabel={t`Close`}>
        <DialogHeader>
          <DialogTitle>{t`Export the debrief data`}</DialogTitle>
          <DialogDescription>{t`A JSON file with the data of the debrief deck, for an agent to build its own slides. It follows the deck's rules: only what you may see, and quotes stay with the team.`}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-medium text-sm">{t`Language of the content`}</legend>
            <RadioGroup value={language} onValueChange={(v) => setLanguage(v as 'en' | 'fr')}>
              <div className="flex items-center gap-2">
                <RadioGroupItem id={`${id}-en`} value="en" />
                <Label htmlFor={`${id}-en`} className="font-normal">
                  {t`English`}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem id={`${id}-fr`} value="fr" />
                <Label htmlFor={`${id}-fr`} className="font-normal">
                  {t`French`}
                </Label>
              </div>
            </RadioGroup>
          </fieldset>
          <div className="flex items-start gap-2">
            <Checkbox
              id={`${id}-proposed`}
              checked={withProposed}
              onCheckedChange={(checked) => setWithProposed(checked === true)}
            />
            <Label htmlFor={`${id}-proposed`} className="grid gap-0.5 font-normal">
              <span>{t`Include what is still to decide`}</span>
              <span className="text-muted-foreground text-xs">{t`Each item not validated yet is marked "to validate".`}</span>
            </Label>
          </div>
          <div className="flex items-start gap-2">
            <Checkbox
              id={`${id}-facts`}
              checked={withFacts}
              onCheckedChange={(checked) => setWithFacts(checked === true)}
            />
            <Label htmlFor={`${id}-facts`} className="grid gap-0.5 font-normal">
              <span>{t`Include the facts of the insights`}</span>
              <span className="text-muted-foreground text-xs">{t`For each insight, the facts it rests on and against, with their verbatims for the team.`}</span>
            </Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
            {t`Cancel`}
          </Button>
          <Button disabled={pending} onClick={() => void run()}>
            {pending ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : null}
            {t`Export (JSON)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
