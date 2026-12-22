import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import type { AgentPreview } from '../../api/types.ts'
import { NOTE_LABELS, replyMeta, toMessages, type Turn } from './preview-utils.ts'

export type PreviewSetup = {
  readonly agentVersionId: string
  readonly knowledgeVersionId: string
  readonly customerName: string
}

type Conversation = {
  readonly turns: readonly Turn[]
  /** Why a real call would have ended here; the test cannot go on. */
  readonly endedBecause: string | undefined
}

const FRESH: Conversation = { turns: [], endedBecause: undefined }

/** One "Test the agent" conversation (plan F-3). Held on this screen only: nothing saved. */
export function useAgentPreview(businessId: string) {
  const [conversation, setConversation] = useState<Conversation>(FRESH)
  const [setup, setSetup] = useState<PreviewSetup>()
  const ask = useMutation({
    mutationFn: ({ using, turns }: { using: PreviewSetup; turns: readonly Turn[] }) =>
      api.post(
        '/admin/businesses/{business_id}/agent/preview',
        {
          agent_profile_version_id: using.agentVersionId,
          knowledge_version_id: using.knowledgeVersionId,
          customer_name: using.customerName.trim() || null,
          messages: toMessages(turns),
        },
        { path: { business_id: businessId } },
      ),
  })

  function answered(turns: readonly Turn[], result: AgentPreview) {
    const next = [...turns]
    if (next.length === 0) next.push({ id: 0, role: 'agent', text: result.greeting })
    if (result.reply !== null)
      next.push({ id: next.length, role: 'agent', text: result.reply, meta: replyMeta(result) })
    setConversation({
      turns: next,
      endedBecause: result.ended ? NOTE_LABELS[result.note ?? 'goodbye'] : undefined,
    })
  }

  function start(using: PreviewSetup) {
    ask.reset()
    setSetup(using)
    setConversation(FRESH)
    ask.mutate({ using, turns: [] }, { onSuccess: (r) => answered([], r) })
  }

  function send(text: string) {
    if (!setup) return
    const turns = [
      ...conversation.turns,
      { id: conversation.turns.length, role: 'customer' as const, text },
    ]
    setConversation({ turns, endedBecause: undefined })
    ask.mutate({ using: setup, turns }, { onSuccess: (r) => answered(turns, r) })
  }

  /** Take back the customer's last message after a failed reply, to edit or resend it. */
  function takeBack(): string | undefined {
    const last = conversation.turns.at(-1)
    if (!last || last.role !== 'customer') return undefined
    setConversation({ turns: conversation.turns.slice(0, -1), endedBecause: undefined })
    ask.reset()
    return last.text
  }

  return {
    ...conversation,
    started: setup !== undefined,
    pending: ask.isPending,
    error: ask.error,
    start,
    /** The same setup from its greeting again. */
    restart: () => setup && start(setup),
    send,
    takeBack,
  }
}
