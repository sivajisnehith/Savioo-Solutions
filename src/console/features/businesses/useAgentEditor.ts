import { requireVersion } from './version-utils.ts'
import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, idempotent, ifMatch } from '../../api/client.ts'
import type { AgentOptions, AgentProfile, Business } from '../../api/types.ts'
import { useToast } from '../../components/ui/index.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import {
  AGENT_FIELDS,
  agentBody,
  agentSchema,
  agentValues,
  type AgentValues,
} from './agent-schema.ts'
import { applyFieldErrors, useBaseline } from './form-utils.ts'
import { businessKeys } from './queries.ts'
import { nextSection, sectionHref } from './sections.ts'
import { agentKeys } from './agent-queries.ts'

export function useAgentEditor({
  business,
  options,
  profile,
}: {
  readonly business: Business
  readonly options: AgentOptions
  readonly profile: AgentProfile | undefined
  readonly published: AgentProfile | undefined
  readonly hasDraft: AgentProfile | undefined
}) {
  const me = useCurrentUser()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [, setParams] = useSearchParams()
  const [createKey] = useState(() => crypto.randomUUID())
  const [publishing, setPublishing] = useState(false)
  const [saveFirst, setSaveFirst] = useState(false)
  const schema = agentSchema(options)
  const form = useForm<AgentValues>({
    resolver: zodResolver(schema),
    defaultValues: agentValues(options, profile),
  })
  const adopt = useCallback(
    (p: AgentProfile) => form.reset(agentValues(options, p)),
    [form, options],
  )
  const { baseRef: base, remember } = useBaseline(profile, form.formState.isDirty, adopt)

  const mode = !profile ? 'create' : profile.status === 'draft' ? 'edit' : 'view'
  const canWrite = can(me, 'admin:business:write')
  const canPublish = can(me, 'admin:config:publish')
  const versionsKey = agentKeys.versions(business.id)

  function refreshed(updated: AgentProfile) {
    // The saved version is what the next save or publish builds on, even before the
    // version list has reloaded.
    remember(updated)
    void queryClient.invalidateQueries({ queryKey: versionsKey })
    void queryClient.invalidateQueries({ queryKey: businessKeys.readiness(business.id) })
    form.reset(agentValues(options, updated))
  }

  const create = useMutation({
    mutationFn: (
      body: Parameters<typeof api.post<'/admin/businesses/{business_id}/agent-profiles'>>[1],
    ) =>
      api.post('/admin/businesses/{business_id}/agent-profiles', body, {
        path: { business_id: business.id },
        headers: idempotent(createKey),
      }),
    onSuccess: (created) => {
      refreshed(created)
      setParams({ version: created.id })
      toast({ title: `Version ${created.version_no} created as a draft` })
    },
    onError: (error) => applyFieldErrors(form, error, AGENT_FIELDS),
  })
  const save = useMutation({
    mutationFn: (values: AgentValues) =>
      api.patch('/admin/agent-profiles/{version_id}', agentBody(values), {
        path: { version_id: requireVersion(profile).id },
        headers: ifMatch(requireVersion(base.current)),
      }),
    onSuccess: (updated) => {
      refreshed(updated)
      toast({ title: 'Draft saved' })
    },
    onError: (error) => applyFieldErrors(form, error, AGENT_FIELDS),
  })
  const publish = useMutation({
    mutationFn: () =>
      api.post('/admin/agent-profiles/{version_id}/publish', undefined, {
        path: { version_id: requireVersion(profile).id },
        headers: ifMatch(requireVersion(base.current)),
      }),
    onSuccess: (done) => {
      setPublishing(false)
      refreshed(done)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      if (business.status === 'draft') void navigate(sectionHref(business.id, nextSection('agent')))
      else toast({ title: `Version ${done.version_no} published` })
    },
  })

  const error = create.error ?? save.error
  const editable = mode !== 'view' && canWrite
  return {
    toast,
    queryClient,
    publishing,
    setPublishing,
    saveFirst,
    setSaveFirst,
    form,
    base,
    mode,
    canWrite,
    canPublish,
    versionsKey,
    create,
    save,
    publish,
    error,
    editable,
  }
}
