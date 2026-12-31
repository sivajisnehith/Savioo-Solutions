// Contact lists and calling a whole list, in the query cache.
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client'
import { isApiError } from '../../api/errors'
import type { CallType, Campaign, ContactLists } from '../../api/types'
import type { ContactRow } from './columns'

const listKeys = {
  all: ['owner', 'lists'] as const,
  lists: ['owner', 'lists', 'all'] as const,
  one: (id: string) => ['owner', 'lists', 'one', id] as const,
  estimate: (id: string) => ['owner', 'lists', 'one', id, 'estimate'] as const,
  campaigns: ['owner', 'lists', 'campaigns'] as const,
  campaign: (id: string) => ['owner', 'lists', 'campaign', id] as const,
  calls: (id: string) => ['owner', 'lists', 'campaign', id, 'calls'] as const,
}

async function contactLists(signal: AbortSignal): Promise<ContactLists> {
  try {
    return await api.get('/contact-lists', { signal })
  } catch (error) {
    // A server from before contact lists: they are not switched on there.
    if (isApiError(error, 'NOT_FOUND')) return { enabled: false, items: [] }
    throw error
  }
}

export function useContactLists() {
  return useQuery({ queryKey: listKeys.lists, queryFn: ({ signal }) => contactLists(signal) })
}

export function useContactList(listId: string) {
  return useQuery({
    queryKey: listKeys.one(listId),
    queryFn: ({ signal }) =>
      api.get('/contact-lists/{list_id}', { path: { list_id: listId }, signal }),
  })
}

export function useEstimate(listId: string) {
  return useQuery({
    queryKey: listKeys.estimate(listId),
    queryFn: ({ signal }) =>
      api.get('/contact-lists/{list_id}/estimate', { path: { list_id: listId }, signal }),
  })
}

export function useCreateList() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, rows, key }: { name: string; rows: ContactRow[]; key: string }) =>
      api.post('/contact-lists', { name, rows }, { headers: idempotent(key) }),
    onSuccess: (list) => {
      queryClient.setQueryData(listKeys.one(list.id), list)
      return queryClient.invalidateQueries({ queryKey: listKeys.lists })
    },
  })
}

export function useDeleteList(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.delete('/contact-lists/{list_id}', { path: { list_id: listId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: listKeys.lists }),
  })
}

export function useCampaigns(enabled: boolean) {
  return useQuery({
    queryKey: listKeys.campaigns,
    enabled,
    queryFn: ({ signal }) => api.get('/campaigns', { signal }),
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.items.find((c) => c.poll_after_ms !== null)?.poll_after_ms ?? false,
  })
}

export function useStartCampaign(listId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ key, callType }: { key: string; callType: CallType | null }) =>
      api.post(
        '/campaigns',
        { list_id: listId, consent: true, ...(callType && { call_type: callType }) },
        { headers: idempotent(key) },
      ),
    onSuccess: (campaign) => {
      queryClient.setQueryData(listKeys.campaign(campaign.id), campaign)
      return queryClient.invalidateQueries({ queryKey: listKeys.campaigns })
    },
  })
}

export function useCampaign(campaignId: string) {
  return useQuery({
    queryKey: listKeys.campaign(campaignId),
    queryFn: ({ signal }) =>
      api.get('/campaigns/{campaign_id}', { path: { campaign_id: campaignId }, signal }),
    refetchInterval: (query) => query.state.data?.poll_after_ms ?? false,
  })
}

export type CampaignAction = 'pause' | 'resume' | 'cancel'

export function useChangeCampaign(campaignId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (action: CampaignAction) =>
      api.post('/campaigns/{campaign_id}/{action}', undefined, {
        path: { campaign_id: campaignId, action },
      }),
    onSuccess: (campaign) => queryClient.setQueryData(listKeys.campaign(campaignId), campaign),
    // Also after a refusal ("already over"): what is on screen is out of date.
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKeys.all }),
  })
}

export function useCampaignCalls(campaign: Campaign) {
  return useInfiniteQuery({
    queryKey: listKeys.calls(campaign.id),
    queryFn: ({ pageParam, signal }) =>
      api.get('/campaigns/{campaign_id}/calls', {
        path: { campaign_id: campaign.id },
        query: { after: pageParam },
        signal,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_after,
    refetchInterval: campaign.poll_after_ms ?? false,
  })
}
