import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client.ts'
import type { KnowledgeSummary } from '../../api/types.ts'
import { knowledgeKeys } from './knowledge-queries.ts'
import { businessKeys } from './queries.ts'

type Loaded = {
  readonly text: string
  readonly versionId: string | undefined
  readonly nonce: number
}

/** "Load the found text into the editor" after an import failed (plan F-1). The text goes
 * into the draft unsaved, so staff see it and choose to save; with no versions it fills
 * the first draft's form; with only published versions it becomes a new draft. */
export function useLoadFoundText(
  businessId: string,
  versions: readonly KnowledgeSummary[],
  draft: KnowledgeSummary | undefined,
) {
  const queryClient = useQueryClient()
  const [, setParams] = useSearchParams()
  const [loaded, setLoaded] = useState<Loaded>()
  const create = useMutation({
    mutationFn: (text: string) =>
      api.post(
        '/admin/businesses/{business_id}/knowledge',
        { content_text: text },
        { path: { business_id: businessId }, headers: idempotent(crypto.randomUUID()) },
      ),
    onSuccess: (version) => {
      queryClient.setQueryData(knowledgeKeys.version(version.id), version)
      void queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(businessId) })
      void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(businessId) })
      setParams({ version: version.id })
    },
  })

  function loadText(text: string) {
    create.reset()
    const nonce = (loaded?.nonce ?? 0) + 1
    if (draft) {
      setParams({ version: draft.id })
      setLoaded({ text, versionId: draft.id, nonce })
    } else if (versions.length === 0) {
      setLoaded({ text, versionId: undefined, nonce })
    } else {
      create.mutate(text)
    }
  }

  return {
    loaded,
    loadText,
    error: create.error,
    /** The found text, for the editor of `versionId` (undefined: the first draft's form). */
    textFor: (versionId: string | undefined) =>
      loaded && loaded.versionId === versionId ? loaded.text : undefined,
  }
}
