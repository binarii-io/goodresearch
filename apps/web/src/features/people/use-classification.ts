import {
  getGetStudyClassificationQueryKey,
  getListPersonPropertiesQueryKey,
  type StudyClassification,
  useGetStudyClassification,
} from '@goodresearch/api-client'
import { nameKey } from '@goodresearch/shared'
import { useQueryClient } from '@tanstack/react-query'

/**
 * Spec 042: a study's person properties and its people's values. A person is known by their name
 * once case, accents and spaces are ignored (research R1): the schedule and the sessions share it.
 */
export const useClassification = (studyId: string, enabled = true) =>
  useGetStudyClassification(studyId, { query: { enabled, retry: false } })

/** A person's values, by property id. */
export const valuesOf = (
  c: StudyClassification | undefined,
  person: string,
): Readonly<Record<string, string>> => c?.people[nameKey(person)] ?? {}

/** After a change of properties or values: the study's classification and the shared list. */
export const useRefreshClassification = (studyId: string) => {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetStudyClassificationQueryKey(studyId) }),
      queryClient.invalidateQueries({ queryKey: getListPersonPropertiesQueryKey().slice(0, 1) }),
    ])
}
