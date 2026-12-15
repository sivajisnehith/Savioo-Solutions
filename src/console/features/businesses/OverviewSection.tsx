// A business at a glance: what is still missing (readiness), its key settings, and the
// lifecycle actions this person may take. Every action asks first, naming the business.
import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, CircleDashed } from 'lucide-react'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { Business, Readiness } from '../../api/types'
import { Alert, Button, ConfirmDialog, Skeleton, useToast } from '../../components/ui'
import { INPUT_CLASSES } from '../../components/ui/Input'
import { cx } from '../../lib/cx'
import { formatDateTime, formatPaise } from '../../lib/format'
import { can, type AdminPermission } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { CallingPausedNotice } from '../system/CallingPausedNotice'
import { useCallingPaused } from '../system/calling-switch'
import { useBusinessContext } from './business-context'
import { businessKeys } from './queries'
import { sectionForCheck, sectionHref } from './sections'

const REASON_MAX = 500

const CHECK_LABELS: Record<string, string> = {
  profile_complete: 'Business details are complete',
  caller_id_assigned: 'A caller ID is chosen',
  agent_published: 'An agent profile is published',
  knowledge_published: 'A knowledge brief is published',
  rate_plan_assigned: 'A rate plan is assigned',
  owner_present: 'The owner is added',
}

type Action = 'submit' | 'approve' | 'send-back' | 'suspend' | 'reactivate'

type ActionSpec = {
  permission: AdminPermission
  from: Business['status']
  label: string
  title: (name: string) => string
  description: string
  done: (name: string) => string
  tone: 'primary' | 'danger'
  /** A required note or reason, stored with the change and shown on the business. */
  reason?: { field: 'note' | 'reason'; label: string; hint: string }
}

const ACTIONS: Record<Action, ActionSpec> = {
  submit: {
    permission: 'admin:business:write',
    from: 'draft',
    label: 'Submit for review',
    title: (n) => `Submit ${n} for review?`,
    description:
      'A reviewer checks it before it can call anyone. Its legal name and category can no longer be changed.',
    done: (n) => `${n} submitted for review`,
    tone: 'primary',
  },
  approve: {
    permission: 'admin:business:approve',
    from: 'pending_review',
    label: 'Approve',
    title: (n) => `Approve ${n}?`,
    description: 'It becomes active: its agent may call the leads it receives, within its limits.',
    done: (n) => `${n} approved`,
    tone: 'primary',
  },
  'send-back': {
    permission: 'admin:business:approve',
    from: 'pending_review',
    label: 'Send back',
    title: (n) => `Send ${n} back?`,
    description: 'It returns to draft so it can be corrected and submitted again.',
    done: (n) => `${n} sent back`,
    tone: 'primary',
    reason: { field: 'note', label: 'What needs fixing', hint: 'Shown on the business.' },
  },
  suspend: {
    permission: 'admin:business:suspend',
    from: 'active',
    label: 'Suspend',
    title: (n) => `Suspend ${n}?`,
    description:
      'New calls stop at once; a call already running finishes. Queued leads wait. You can reactivate it later.',
    done: (n) => `${n} suspended`,
    tone: 'danger',
    reason: { field: 'reason', label: 'Reason', hint: 'Recorded in the audit log.' },
  },
  reactivate: {
    permission: 'admin:business:suspend',
    from: 'suspended',
    label: 'Reactivate',
    title: (n) => `Reactivate ${n}?`,
    description: 'It becomes active again and may call its leads. Readiness is checked again.',
    done: (n) => `${n} reactivated`,
    tone: 'primary',
  },
}

function ReadinessList({ business, readiness }: { business: Business; readiness?: Readiness }) {
  if (!readiness) return <Skeleton className="h-40 w-full max-w-form" />
  return (
    <ul className="flex flex-col divide-y divide-border rounded-md border border-border bg-surface">
      {readiness.checks.map((check) => {
        const section = sectionForCheck(check.key)
        return (
          <li key={check.key} className="flex flex-wrap items-start gap-3 px-3 py-2.5">
            {check.ok ? (
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 text-success-fg" />
            ) : (
              <CircleDashed aria-hidden="true" className="mt-0.5 size-4 text-text-muted" />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <span>
                {CHECK_LABELS[check.key] ?? check.key}
                <span className="sr-only">{check.ok ? ': done' : ': to do'}</span>
              </span>
              {!check.ok && check.hint && (
                <span className="text-sm text-text-muted">{check.hint}</span>
              )}
            </div>
            {!check.ok && section && (
              <Link
                to={sectionHref(business.id, section.path)}
                className="inline-flex min-h-7 items-center text-sm font-medium text-link hover:underline"
              >
                Go to {section.label.toLowerCase()}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-text-muted">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function ActionDialog({
  business,
  action,
  onClose,
}: {
  business: Business
  action: Action
  onClose: () => void
}) {
  const spec = ACTIONS[action]
  const queryClient = useQueryClient()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)
  const reasonId = useId()
  const run = useMutation({
    mutationFn: () => {
      const path = { business_id: business.id }
      const text = reason.trim()
      switch (action) {
        case 'submit':
          return api.post('/admin/businesses/{business_id}/submit', undefined, { path })
        case 'approve':
          return api.post('/admin/businesses/{business_id}/approve', undefined, { path })
        case 'send-back':
          return api.post('/admin/businesses/{business_id}/send-back', { note: text }, { path })
        case 'suspend':
          return api.post('/admin/businesses/{business_id}/suspend', { reason: text }, { path })
        case 'reactivate':
          return api.post('/admin/businesses/{business_id}/reactivate', undefined, { path })
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(businessKeys.detail(business.id), updated)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      void queryClient.invalidateQueries({ queryKey: ['businesses', 'list'] })
      toast({ title: spec.done(business.display_name) })
      onClose()
    },
    onError: (error) => {
      // What is missing, or a status someone else just changed: show the latest.
      if (isApiError(error, 'NOT_READY') || isApiError(error, 'INVALID_STATE')) {
        void queryClient.invalidateQueries({ queryKey: businessKeys.detail(business.id) })
        void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      }
    },
  })

  function confirm() {
    if (spec.reason && !reason.trim()) {
      setMissing(true)
      return
    }
    run.mutate()
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={spec.title(business.display_name)}
      description={spec.description}
      confirmLabel={spec.label}
      tone={spec.tone}
      onConfirm={confirm}
      pending={run.isPending}
    >
      {run.error ? (
        <Alert tone="danger" title={`${spec.label}: not done.`}>
          {errorMessage(run.error)}
        </Alert>
      ) : null}
      {spec.reason && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={reasonId} className="font-medium">
            {spec.reason.label}
          </label>
          <textarea
            id={reasonId}
            value={reason}
            maxLength={REASON_MAX}
            rows={3}
            onChange={(e) => {
              setReason(e.target.value)
              setMissing(false)
            }}
            aria-invalid={missing || undefined}
            aria-describedby={`${reasonId}-message`}
            className={cx(INPUT_CLASSES, 'h-auto py-2')}
          />
          <p
            id={`${reasonId}-message`}
            className={cx('text-sm', missing ? 'text-danger-fg' : 'text-text-muted')}
          >
            {missing ? `Write the ${spec.reason.field} first.` : spec.reason.hint}
          </p>
        </div>
      )}
    </ConfirmDialog>
  )
}

export function OverviewSection() {
  const { business, readiness } = useBusinessContext()
  const me = useCurrentUser()
  const paused = useCallingPaused()
  const [open, setOpen] = useState<Action | null>(null)
  const available = (Object.keys(ACTIONS) as Action[]).filter(
    (a) => ACTIONS[a].from === business.status && can(me, ACTIONS[a].permission),
  )
  const onboarding = business.status === 'draft' || business.status === 'pending_review'

  return (
    <div className="flex flex-col gap-8">
      {available.length > 0 && (
        <section aria-labelledby="actions-heading" className="flex flex-col gap-3">
          <h2 id="actions-heading" className="text-md font-semibold">
            Actions
          </h2>
          {business.status === 'draft' && readiness && !readiness.ready && (
            <p className="text-text-muted">
              Complete the items below before submitting. The reviewer checks them again.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {available.map((a) => (
              <Button
                key={a}
                variant={
                  ACTIONS[a].tone === 'danger'
                    ? 'danger'
                    : a === 'send-back'
                      ? 'secondary'
                      : 'primary'
                }
                onClick={() => setOpen(a)}
              >
                {ACTIONS[a].label}
              </Button>
            ))}
          </div>
        </section>
      )}

      {(onboarding || (readiness && !readiness.ready)) && (
        <section aria-labelledby="readiness-heading" className="flex max-w-form flex-col gap-3">
          <h2 id="readiness-heading" className="text-md font-semibold">
            Readiness
          </h2>
          <ReadinessList business={business} readiness={readiness} />
        </section>
      )}

      <section aria-labelledby="settings-heading" className="flex flex-col gap-3">
        <h2 id="settings-heading" className="text-md font-semibold">
          Calling
        </h2>
        <CallingPausedNotice />
        <dl className="grid max-w-form gap-4 sm:grid-cols-2">
          <Fact term="Calling">
            {business.calling_enabled
              ? paused
                ? 'On here, paused for every business'
                : 'On'
              : 'Switched off'}
          </Fact>
          <Fact term="Hours">
            {business.calling_window_start} to {business.calling_window_end}, India time
          </Fact>
          <Fact term="Calls per day">{business.daily_call_cap}</Fact>
          <Fact term="Longest call">{Math.round(business.max_call_seconds / 60)} minutes</Fact>
          <Fact term="Monthly spend limit">
            {business.monthly_spend_cap_paise === null
              ? 'No limit'
              : formatPaise(business.monthly_spend_cap_paise)}
          </Fact>
          <Fact term="Created">{formatDateTime(business.created_at)}</Fact>
          {business.approved_at && (
            <Fact term="Approved">{formatDateTime(business.approved_at)}</Fact>
          )}
        </dl>
      </section>

      {open && <ActionDialog business={business} action={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
