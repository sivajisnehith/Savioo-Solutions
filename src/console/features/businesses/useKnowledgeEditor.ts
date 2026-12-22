import { requireVersion } from './version-utils.ts'
import { useCallback, useId, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, idempotent, ifMatch } from '../../api/client.ts'
import type { Business, Knowledge, KnowledgeOptions, KnowledgeSummary } from '../../api/types.ts'
import { useToast } from '../../components/ui/index.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { length } from './agent-schema.ts'
import { useBaseline } from './form-utils.ts'
import { businessKeys } from './queries.ts'
import { nextSection, sectionHref } from './sections.ts'
import { knowledgeKeys } from './knowledge-queries.ts'

export function useKnowledgeEditor({
  business,
  options,
  version,
  published,
  initialText,
}: {
  readonly business: Business
  readonly options: KnowledgeOptions
  readonly version: Knowledge | undefined
  /** Text to start from instead of the version's (found by a website import), unsaved. */
  readonly initialText?: string | undefined
  readonly published: KnowledgeSummary | undefined
  readonly draft: KnowledgeSummary | undefined
}) {
  const me = useCurrentUser()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [, setParams] = useSearchParams()
  const [createKey] = useState(() => crypto.randomUUID())
  const [text, setText] = useState(initialText ?? version?.content_text ?? options.template)
  const [saved, setSaved] = useState(version?.content_text ?? options.template)
  const [publishing, setPublishing] = useState(false)
  const [saveFirst, setSaveFirst] = useState(false)
  const textId = useId()
  const dirty = text !== saved
  const adopt = useCallback((k: Knowledge) => {
    setText(k.content_text)
    setSaved(k.content_text)
  }, [])
  const { baseRef, remember } = useBaseline(version, dirty, adopt)

  const mode = !version ? 'create' : version.status === 'draft' ? 'edit' : 'view'
  const canWrite = can(me, 'admin:business:write')
  const canPublish = can(me, 'admin:config:publish')
  const chars = length(text)

  const publishedText = useQuery({
    queryKey: knowledgeKeys.version(published?.id ?? ''),
    queryFn: ({ signal }) =>
      api.get('/admin/knowledge/{version_id}', {
        path: { version_id: requireVersion(published).id },
        signal,
      }),
    enabled: publishing && !!published,
  })

  function refreshed(k: Knowledge) {
    remember(k)
    setText(k.content_text)
    setSaved(k.content_text)
    queryClient.setQueryData(knowledgeKeys.version(k.id), k)
    void queryClient.invalidateQueries({ queryKey: knowledgeKeys.versions(business.id) })
    void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(business.id) })
  }

  const create = useMutation({
    mutationFn: (body: { content_text?: string; copy_from_version_id?: string }) =>
      api.post('/admin/businesses/{business_id}/knowledge', body, {
        path: { business_id: business.id },
        headers: idempotent(createKey),
      }),
    onSuccess: (k) => {
      refreshed(k)
      setParams({ version: k.id })
      toast({ title: `Version ${k.version_no} created as a draft` })
    },
  })
  const save = useMutation({
    mutationFn: () =>
      api.patch(
        '/admin/knowledge/{version_id}',
        { content_text: text },
        {
          path: { version_id: requireVersion(version).id },
          headers: ifMatch(requireVersion(baseRef.current)),
        },
      ),
    onSuccess: (k) => {
      refreshed(k)
      toast({ title: 'Draft saved' })
    },
  })
  const publish = useMutation({
    mutationFn: () =>
      api.post('/admin/knowledge/{version_id}/publish', undefined, {
        path: { version_id: requireVersion(version).id },
        headers: ifMatch(requireVersion(baseRef.current)),
      }),
    onSuccess: (k) => {
      setPublishing(false)
      refreshed(k)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      if (business.status === 'draft')
        void navigate(sectionHref(business.id, nextSection('knowledge')))
      else toast({ title: `Version ${k.version_no} published` })
    },
  })

  const editable = mode !== 'view' && canWrite
  const tooLongToSave = chars > options.draft_max_chars
  return {
    toast,
    queryClient,
    text,
    setText,
    saved,
    publishing,
    setPublishing,
    saveFirst,
    setSaveFirst,
    textId,
    dirty,
    mode,
    canWrite,
    canPublish,
    chars,
    publishedText,
    create,
    save,
    publish,
    editable,
    tooLongToSave,
  }
}
