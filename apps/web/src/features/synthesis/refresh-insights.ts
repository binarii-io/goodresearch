import {
  getGetInsightQueryKey,
  getGetInsightsQueryKey,
  getListInsightFactsQueryKey,
} from '@goodresearch/api-client'
import { useQueryClient } from '@tanstack/react-query'

/** Refreshes what an insight change shows: the tab, the insight, the facts panel. */
export const useRefreshInsights = (projectId: string) => {
  const queryClient = useQueryClient()
  return async (insightId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetInsightsQueryKey(projectId) }),
      queryClient.invalidateQueries({ queryKey: getListInsightFactsQueryKey(projectId) }),
      insightId
        ? queryClient.invalidateQueries({ queryKey: getGetInsightQueryKey(projectId, insightId) })
        : undefined,
    ])
  }
}
