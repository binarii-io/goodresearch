import type { StudyClassification } from '@goodresearch/api-client'
import { Button } from '@goodresearch/ui/components/button'
import { TagIcon } from '@goodresearch/ui/components/icons'
import { useLingui } from '@lingui/react/macro'
import { useState } from 'react'
import { AddPropertyDialog } from './property-picker.tsx'
import { valuesOf } from './use-classification.ts'
import { ValueField } from './value-field.tsx'

/** Spec 042: opens "Add a property" for a study. */
export function AddPropertyButton({
  studyId,
  classification,
}: {
  studyId: string
  classification: StudyClassification
}) {
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  if (!classification.canChange) return null
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <TagIcon aria-hidden />
        {t`Add a property`}
      </Button>
      {open ? (
        <AddPropertyDialog
          studyId={studyId}
          classification={classification}
          open
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  )
}

/**
 * Spec 042 US2, US3: a person's values, one field per property of the study, in its order. Read
 * only for people who cannot change the study.
 */
export function PersonValues({
  studyId,
  classification,
  person,
}: {
  studyId: string
  classification: StudyClassification
  person: string
}) {
  const { t } = useLingui()
  const values = valuesOf(classification, person)
  if (classification.properties.length === 0) return null
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {classification.properties.map((p) => (
        <div key={p.id} className="grid gap-1.5">
          <span className="font-medium text-sm">{p.name}</span>
          {classification.canChange ? (
            <ValueField
              studyId={studyId}
              propertyId={p.id}
              person={person}
              value={values[p.id] ?? ''}
              label={t`${p.name} of ${person}`}
            />
          ) : (
            <p className="text-sm">{values[p.id] ?? '—'}</p>
          )}
        </div>
      ))}
    </div>
  )
}
