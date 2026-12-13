import {
  getGetInsightQueryKey,
  getGetInsightsQueryKey,
  getListInsightFactsQueryKey,
} from '@goodresearch/api-client'
import { useQueryClient } from '@tanstack/react-query'

/**
 * Spec 047: a fact kept in an insight may have been accepted in its study, so the studies' fact
 * lists, boards and counts are stale too (whatever the study: an insight spans several), and so
 * are a usability study's results and sessions (an observation is accepted with its fact).
 */
const studyFacts = (key: readonly unknown[]) =>
  typeof key[0] === 'string' &&
  (/^\/api\/studies\/[^/]+\/(facts|fact-board|survey-facts|usability\/results)(\/|$)/.test(
    key[0],
  ) ||
    /^\/api\/usability\/sessions\/[^/]+(\/observations)?$/.test(key[0]))

/** Refreshes what an insight change shows: the tab, the insight, the facts panel, the facts. */
export const useRefreshInsights = (projectId: string) => {
  const queryClient = useQueryClient()
  return async (insightId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey(projectId) }),
      queryClient.invalidateQueries({ queryKey: getListInsightFactsQueryKey(projectId) }),
      queryClient.invalidateQueries({ predicate: (q) => studyFacts(q.queryKey) }),
      insightId
        ? queryClient.invalidateQueries({ queryKey: getGetInsightQueryKey(projectId, insightId) })
        : undefined,
    ])
  }
}
