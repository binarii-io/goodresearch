import type { Fact, FactsPage, ListFactsParams } from '@goodresearch/api-client'
import { useLingui } from '@lingui/react/macro'
import type { ReactNode } from 'react'
import { Choice } from './choice.tsx'
import { POLARITIES } from './labels.ts'

export const ALL = 'all'
export type FactStatusFilter = 'to-decide' | 'accepted' | 'rejected' | 'all'

/** Spec 044 R5: the filters of a study's facts, shared by Cards and List; `all` is unset. */
export type FactFilters = {
  readonly status: FactStatusFilter
  readonly theme: string
  readonly polarity: string
  readonly participant: string
  readonly session: string
}

/** The team starts on the facts to decide, a reader on the accepted ones (FR-003). */
export const startFilters = (canChange: boolean): FactFilters => ({
  status: canChange ? 'to-decide' : 'accepted',
  theme: ALL,
  polarity: ALL,
  participant: ALL,
  session: ALL,
})

/** The page of the study's facts these filters show. */
export const factsQuery = (f: FactFilters, page: number): ListFactsParams => ({
  status: f.status,
  page,
  ...(f.theme !== ALL ? { theme: f.theme } : {}),
  ...(f.polarity !== ALL ? { polarity: f.polarity as Fact['polarity'] } : {}),
  ...(f.participant !== ALL ? { participant: f.participant } : {}),
  ...(f.session !== ALL ? { sessionId: f.session } : {}),
})

/** The filters bar of a study's facts (FR-018 of spec 012), with an action at its end. */
export function FactFiltersBar({
  filters,
  onChange,
  data,
  canChange,
  action,
}: {
  filters: FactFilters
  onChange: (filters: FactFilters) => void
  /** The page shown: its themes, participants and interviews fill the choices. */
  data: FactsPage | undefined
  canChange: boolean
  action?: ReactNode
}) {
  const { t, i18n } = useLingui()
  const set = (change: Partial<FactFilters>) => onChange({ ...filters, ...change })
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Choice
        label={t`Status`}
        value={filters.status}
        onChange={(v) => set({ status: v as FactStatusFilter })}
        className="w-36"
        options={[
          { value: 'all', label: t`All` },
          { value: 'to-decide', label: t`To decide` },
          { value: 'accepted', label: t`Accepted` },
          ...(canChange ? [{ value: 'rejected', label: t`Rejected` }] : []),
        ]}
      />
      <Choice
        label={t`Theme`}
        value={filters.theme}
        onChange={(v) => set({ theme: v })}
        className="w-52"
        options={[
          { value: ALL, label: t`All themes` },
          ...(data?.themes ?? []).map((x) => ({ value: x.id, label: x.title })),
          { value: 'other', label: t`Other` },
        ]}
      />
      <Choice
        label={t`Polarity`}
        value={filters.polarity}
        onChange={(v) => set({ polarity: v })}
        className="w-36"
        options={[
          { value: ALL, label: t`All` },
          ...Object.entries(POLARITIES).map(([value, label]) => ({
            value,
            label: i18n._(label),
          })),
        ]}
      />
      <Choice
        label={t`Participant`}
        value={filters.participant}
        onChange={(v) => set({ participant: v })}
        className="w-40"
        options={[
          { value: ALL, label: t`Everyone` },
          ...(data?.participants ?? []).map((p) => ({ value: p.code, label: p.label })),
        ]}
      />
      <Choice
        label={t`Interview`}
        value={filters.session}
        onChange={(v) => set({ session: v })}
        className="w-56"
        options={[
          { value: ALL, label: t`All interviews` },
          ...(data?.interviews ?? []).map((i) => ({
            value: i.sessionId,
            label: i.number ? t`Interview ${i.number}` : i.title,
          })),
        ]}
      />
      {action}
    </div>
  )
}
