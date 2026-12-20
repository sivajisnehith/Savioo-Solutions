import { businessKeys } from './queries.ts'

export const VERSIONS_SHOWN = 50

export const knowledgeKeys = {
  options: ['knowledge-options'] as const,
  versions: (businessId: string) => [...businessKeys.of(businessId), 'knowledge'] as const,
  version: (id: string) => ['knowledge', id] as const,
}
