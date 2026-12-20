// The owner's way into the owner app (Phase 3 F-6): where their setup stands, and a
// one-time setup link for staff to send on WhatsApp. A new link stops earlier ones; the
// link is shown once (the server keeps only a hash of it).
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage } from '../../api/errors'
import type { Owner } from '../../api/types'
import { Alert, Button, CopyButton, Input, StatusBadge } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { businessKeys } from './queries'

type Progress = { tone: 'success' | 'warning' | 'neutral'; label: string; text: string }

function progressOf(owner: Owner): Progress {
  if (owner.status === 'disabled')
    return { tone: 'neutral', label: 'Disabled', text: 'This owner cannot log in.' }
  if (owner.password_set || owner.google_linked) {
    const ways = [owner.password_set && 'a password', owner.google_linked && 'Google']
      .filter(Boolean)
      .join(' and ')
    return { tone: 'success', label: 'Can log in', text: `Logs in at /app with ${ways}.` }
  }
  if (owner.pending_link_expires_at)
    return {
      tone: 'warning',
      label: 'Link sent',
      text: `They have not set a password yet. The link works until ${formatDateTime(owner.pending_link_expires_at)}.`,
    }
  return {
    tone: 'neutral',
    label: 'Not set up',
    text: 'Create a setup link and send it to them on WhatsApp.',
  }
}

export function OwnerAccess({
  businessId,
  owner,
  editable,
}: {
  businessId: string
  owner: Owner
  editable: boolean
}) {
  const queryClient = useQueryClient()
  const [issued, setIssued] = useState<{ url: string; expires_at: string } | null>(null)
  const create = useMutation({
    mutationFn: () =>
      api.post('/admin/businesses/{business_id}/owner/setup-link', undefined, {
        path: { business_id: businessId },
      }),
    onSuccess: (link) => {
      setIssued(link)
      void queryClient.invalidateQueries({ queryKey: businessKeys.owner(businessId) })
    },
  })
  const progress = progressOf(owner)
  const canLogIn = owner.password_set || owner.google_linked
  const disabled = owner.status === 'disabled'

  return (
    <section aria-labelledby="owner-access" className="flex max-w-form flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="owner-access" className="text-base font-semibold">
          Owner app access
        </h3>
        <StatusBadge tone={progress.tone}>{progress.label}</StatusBadge>
      </div>
      <p className="text-text-muted">{progress.text}</p>
      {!owner.email && (
        <Alert tone="info" title="Add the owner's email first: it is their login name." />
      )}
      {create.isError && <Alert tone="danger" title={errorMessage(create.error)} />}
      {issued && (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-subtle p-4">
          <label htmlFor="owner-setup-link" className="text-sm font-medium">
            Setup link for {owner.display_name}
          </label>
          <div className="flex gap-2">
            <Input id="owner-setup-link" value={issued.url} readOnly className="font-mono" />
            <CopyButton value={issued.url} label="Copy setup link" text="Copy" size="md" />
          </div>
          <p className="text-sm text-text-muted">
            Send it on WhatsApp now: it is shown only once. It works once, until{' '}
            {formatDateTime(issued.expires_at)}. Earlier links stopped working.
          </p>
        </div>
      )}
      {editable && owner.email && !disabled && (
        <Button className="self-start" loading={create.isPending} onClick={() => create.mutate()}>
          {canLogIn || owner.pending_link_expires_at
            ? 'Create a new setup link'
            : 'Create setup link'}
        </Button>
      )}
    </section>
  )
}
