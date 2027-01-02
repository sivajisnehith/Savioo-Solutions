// Voice: listen to the voices on offer and pick the one the agent speaks with.
import { useState } from 'react'
import { errorMessage } from '../../api/errors'
import type { AgentVoice, OwnerVoice } from '../../api/types'
import { EmptyState, ErrorState, OWNER_APP_NAME, PageHeader, Skeleton } from '../../components/ui'
import { useCurrentUser } from '../../features/session/current-user'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { NoBusiness } from '../NoBusiness'
import { activeBusiness } from '../owner-session'
import { UseVoiceDialog } from './UseVoiceDialog'
import { useAgentVoice } from './voice-queries'
import { useVoiceSample } from './useVoiceSample'
import { VoiceCard } from './VoiceCard'

export function VoicePage() {
  const hasBusiness = activeBusiness(useCurrentUser()) !== null
  return (
    <>
      <PageHeader
        title="Voice"
        description="Choose the voice your agent speaks with. Each sample sounds as it does on a phone call."
        app={OWNER_APP_NAME}
      />
      {hasBusiness ? <Voice /> : <NoBusiness />}
    </>
  )
}

function Voice() {
  const agent = useAgentVoice()
  const slow = useDelayedFlag(agent.isPending)
  if (agent.isPending) return slow && <Skeleton className="h-64 w-full" />
  if (agent.isError)
    return (
      <ErrorState
        message={errorMessage(agent.error)}
        onRetry={() => void agent.refetch()}
        retrying={agent.isFetching}
      />
    )
  if (agent.data === null || agent.data.voices.length === 0)
    return (
      <EmptyState title="You cannot change the voice here yet.">
        Ask your Savioo contact if you want another voice.
      </EmptyState>
    )
  return <Voices agent={agent.data} />
}

function Voices({ agent }: { agent: AgentVoice }) {
  const sample = useVoiceSample()
  const [chosen, setChosen] = useState<OwnerVoice | null>(null)
  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {agent.voices.map((voice) => (
          <VoiceCard
            key={voice.id}
            voice={voice}
            inUse={voice.id === agent.current}
            sample={sample}
            onUse={() => setChosen(voice)}
          />
        ))}
      </ul>
      {chosen && <UseVoiceDialog voice={chosen} agent={agent} onClose={() => setChosen(null)} />}
    </>
  )
}
