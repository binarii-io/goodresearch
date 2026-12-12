import { useGetValueSuggestions, useSetPersonValue } from '@goodresearch/api-client'
import { Input } from '@goodresearch/ui/components/input'
import { useLingui } from '@lingui/react/macro'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { errorMessage } from '../workspace/errors.ts'
import { useRefreshClassification } from './use-classification.ts'

/**
 * Spec 042 US2: one person's value for one property. While typing, the values the team already
 * uses for it are proposed (most people first); saved on Enter or when the field is left, written
 * as the team already writes it (research R3). Escape puts the value back.
 */
export function ValueField({
  studyId,
  propertyId,
  person,
  value,
  label,
  className,
}: {
  studyId: string
  propertyId: string
  person: string
  value: string
  /** The accessible name, e.g. "Department of Sam". */
  label: string
  className?: string
}) {
  const { i18n } = useLingui()
  const listId = useId()
  const [draft, setDraft] = useState(value)
  const [focused, setFocused] = useState(false)
  const set = useSetPersonValue()
  const refresh = useRefreshClassification(studyId)
  const suggestions = useGetValueSuggestions(
    studyId,
    draft.trim() ? { propertyId, q: draft.trim() } : { propertyId },
    { query: { enabled: focused, staleTime: 30_000 } },
  )
  useEffect(() => {
    if (!focused) setDraft(value)
  }, [value, focused])

  const save = () => {
    if (draft.trim() === value.trim()) return
    void set
      .mutateAsync({ studyId, data: { person, propertyId, value: draft.trim() || null } })
      .then((saved) => {
        setDraft(saved.value ?? '')
        return refresh()
      })
      .catch((failure: unknown) => {
        setDraft(value)
        toast.error(errorMessage(i18n, failure))
      })
  }

  return (
    <>
      <Input
        aria-label={label}
        className={className}
        value={draft}
        maxLength={120}
        list={listId}
        autoComplete="off"
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          save()
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            save()
          } else if (e.key === 'Escape') setDraft(value)
        }}
      />
      <datalist id={listId}>
        {(suggestions.data?.values ?? []).map((s) => (
          <option key={s.value} value={s.value} label={`${s.value} · ${s.people}`} />
        ))}
      </datalist>
    </>
  )
}
