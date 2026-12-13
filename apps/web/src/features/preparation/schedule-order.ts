import type { PlannedInterview } from '@goodresearch/api-client'

/** Spec 045: the schedule in date order (as read), or by person to interview. */
export type ScheduleOrder = 'date' | 'name-asc' | 'name-desc'

/** A press on the header: date → A to Z → Z to A → date (FR-002). */
export const nextOrder = (order: ScheduleOrder): ScheduleOrder =>
  order === 'date' ? 'name-asc' : order === 'name-asc' ? 'name-desc' : 'date'

/**
 * FR-003: by person to interview, accents and case ignored, numbers as numbers, in the interface
 * language; equal names keep the date order (a stable sort over the rows as read).
 */
export const sortedSchedule = (
  rows: readonly PlannedInterview[],
  order: ScheduleOrder,
  locale: string,
): PlannedInterview[] => {
  if (order === 'date') return [...rows]
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true })
  const sign = order === 'name-asc' ? 1 : -1
  return [...rows].sort((a, b) => sign * collator.compare(a.interviewee, b.interviewee))
}
