// The agent's voice: what the owner may pick and what calls use now.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { isApiError } from '../../api/errors'
import type { AgentVoice } from '../../api/types'

const VOICE_KEY = ['owner', 'agent', 'voice'] as const

async function agentVoice(signal: AbortSignal): Promise<AgentVoice | null> {
  try {
    return await api.get('/agent/voice', { signal })
  } catch (error) {
    // A server from before owners could choose.
    if (isApiError(error, 'NOT_FOUND')) return null
    throw error
  }
}

/** Null when this server cannot change voices yet. */
export function useAgentVoice() {
  return useQuery({ queryKey: VOICE_KEY, queryFn: ({ signal }) => agentVoice(signal) })
}

export function useChooseVoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (choice: { voice_id: string; rename_agent: boolean }) =>
      api.put('/agent/voice', choice, {}),
    onSuccess: (voice) => queryClient.setQueryData(VOICE_KEY, voice),
    // What is on screen may be out of date (the voice was taken off the list).
    onError: () => queryClient.invalidateQueries({ queryKey: VOICE_KEY }),
  })
}
