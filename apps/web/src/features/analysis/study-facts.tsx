import { LayersIcon, ListIcon } from '@goodresearch/ui/components/icons'
import { Segmented, SegmentedItem } from '@goodresearch/ui/components/segmented'
import { useLingui } from '@lingui/react/macro'
import { useState } from 'react'
import { useCanChange } from '../workspace/read-only.tsx'
import { FactCards } from './fact-cards.tsx'
import { type FactFilters, startFilters } from './fact-filters.tsx'
import { FactsList } from './facts-list.tsx'

export type FactsMode = 'cards' | 'list'

/** Spec 044: the mode and filters of a study's facts, held where they must outlive the view (R5). */
export const useStudyFactsState = () => {
  const canChange = useCanChange()
  const [mode, setMode] = useState<FactsMode>('cards')
  const [filters, setFilters] = useState<FactFilters>(() => startFilters(canChange))
  return { mode, onMode: setMode, filters, onFilters: setFilters }
}

/** Spec 044: a study's facts as cards (first) or as the list, with the same filters. */
export function StudyFacts({
  studyId,
  mode,
  onMode,
  filters,
  onFilters,
  counts,
  onOpen,
}: ReturnType<typeof useStudyFactsState> & {
  studyId: string
  counts?: { toDecide: number; accepted: number; rejected: number } | undefined
  onOpen?: ((sessionId: string, segmentId: string) => void) | undefined
}) {
  const { t } = useLingui()
  return (
    <div className="grid gap-4">
      <Segmented aria-label={t`Display`}>
        <SegmentedItem pressed={mode === 'cards'} onClick={() => onMode('cards')}>
          <LayersIcon aria-hidden />
          {t`Cards`}
        </SegmentedItem>
        <SegmentedItem pressed={mode === 'list'} onClick={() => onMode('list')}>
          <ListIcon aria-hidden />
          {t`List`}
        </SegmentedItem>
      </Segmented>
      {mode === 'cards' ? (
        <FactCards
          studyId={studyId}
          filters={filters}
          onFilters={onFilters}
          counts={counts}
          {...(onOpen ? { onOpen } : {})}
        />
      ) : (
        <FactsList
          studyId={studyId}
          filters={filters}
          onFilters={onFilters}
          {...(onOpen ? { onOpen } : {})}
        />
      )}
    </div>
  )
}

/** A reader's facts (no Analysis tab around them): the same view, its state its own. */
export function ReaderFacts({ studyId }: { studyId: string }) {
  const state = useStudyFactsState()
  return <StudyFacts studyId={studyId} {...state} />
}
