// Confirms a new voice, and offers to change the agent's name with it.
import { useState } from 'react'
import { errorMessage } from '../../api/errors'
import type { AgentVoice, OwnerVoice } from '../../api/types'
import { Alert, ConfirmDialog, useToast } from '../../components/ui'
import { useChooseVoice } from './voice-queries'

type UseVoiceDialogProps = {
  readonly voice: OwnerVoice
  readonly agent: AgentVoice
  readonly onClose: () => void
}

export function UseVoiceDialog({ voice, agent, onClose }: UseVoiceDialogProps) {
  const toast = useToast()
  const choose = useChooseVoice()
  // An agent called after another of these voices would say the wrong name.
  const [rename, setRename] = useState(agent.voices.some((v) => v.name === agent.agent_name))
  const canRename = agent.agent_name !== voice.name

  function handleConfirm() {
    choose.mutate(
      { voice_id: voice.id, rename_agent: canRename && rename },
      {
        onSuccess: () => {
          onClose()
          toast({ title: `Your agent now speaks with ${voice.name}'s voice` })
        },
      },
    )
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={`Use ${voice.name}'s voice?`}
      description="Your agent speaks with this voice from the next call. You can change it again at any time."
      confirmLabel="Use this voice"
      tone="primary"
      pending={choose.isPending}
      onConfirm={handleConfirm}
    >
      {canRename && (
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-border p-3">
          <input
            type="checkbox"
            checked={rename}
            disabled={choose.isPending}
            onChange={(event) => setRename(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-accent"
          />
          <span className="min-w-0 break-words">
            Also change your agent's name from {agent.agent_name} to {voice.name}
          </span>
        </label>
      )}
      {choose.isError && <Alert tone="danger" title={errorMessage(choose.error)} />}
    </ConfirmDialog>
  )
}
