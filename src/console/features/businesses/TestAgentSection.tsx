import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { EmptyState, ErrorState, Forbidden, Skeleton } from '../../components/ui/index.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { agentKeys, VERSIONS_SHOWN } from './agent-queries.ts'
import { useBusinessContext } from './business-context.ts'
import { knowledgeKeys } from './knowledge-queries.ts'
import { TestChat } from './TestChat.tsx'
import { TestSetup } from './TestSetup.tsx'
import { useAgentPreview } from './useAgentPreview.ts'

function Frame({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold">Test the agent</h2>
        <p className="max-w-form text-text-muted">
          Type what a customer would say. The agent answers as on a call: same model, same rules,
          from the versions chosen here, drafts included. Nothing is saved or charged.
        </p>
      </div>
      {children}
    </div>
  )
}

function useTestData(businessId: string) {
  const options = useQuery({
    queryKey: agentKeys.options,
    queryFn: ({ signal }) => api.get('/admin/agent-options', { signal }),
    staleTime: Infinity,
  })
  const agents = useQuery({
    queryKey: agentKeys.versions(businessId),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/agent-profiles', {
        path: { business_id: businessId },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })
  const briefs = useQuery({
    queryKey: knowledgeKeys.versions(businessId),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/knowledge', {
        path: { business_id: businessId },
        query: { limit: VERSIONS_SHOWN },
        signal,
      }),
  })
  const queries = [options, agents, briefs]
  return {
    options: options.data,
    agents: agents.data?.items,
    briefs: briefs.data?.items,
    error: queries.map((q) => q.error).find((e) => e !== null) ?? null,
    refetch: () => queries.forEach((q) => void q.refetch()),
  }
}

export function TestAgentSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const data = useTestData(business.id)
  const chat = useAgentPreview(business.id)

  if (!can(me, 'admin:business:write'))
    return (
      <Frame>
        <Forbidden what="testing this agent" />
      </Frame>
    )
  if (data.error)
    return (
      <Frame>
        <ErrorState
          message={errorMessage(data.error)}
          requestId={isApiError(data.error) ? (data.error.requestId ?? undefined) : undefined}
          onRetry={data.refetch}
        />
      </Frame>
    )
  if (!data.options || !data.agents || !data.briefs)
    return (
      <Frame>
        <Skeleton className="h-48 w-full max-w-form" />
      </Frame>
    )
  if (data.agents.length === 0 || data.briefs.length === 0)
    return (
      <Frame>
        <EmptyState title="Nothing to test yet">
          Write an agent and a knowledge brief first. Drafts are enough.
        </EmptyState>
      </Frame>
    )
  return (
    <Frame>
      <TestSetup
        agents={data.agents}
        briefs={data.briefs}
        models={data.options.llm_model_options}
        started={chat.started}
        pending={chat.pending && chat.turns.length === 0}
        onStart={chat.start}
      />
      {chat.started && (
        <section aria-label="Conversation" className="max-w-form border-t border-border pt-5">
          <TestChat chat={chat} />
        </section>
      )}
    </Frame>
  )
}
