import { businessKeys } from './queries.ts'

export const VERSIONS_SHOWN = 50

export const agentKeys = {
  options: ['agent-options'] as const,
  versions: (businessId: string) => [...businessKeys.of(businessId), 'agent-profiles'] as const,
}
