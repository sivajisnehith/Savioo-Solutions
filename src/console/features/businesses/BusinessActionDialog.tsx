import { useId, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import type { Business } from '../../api/types.ts'
import { Alert, ConfirmDialog, useToast } from '../../components/ui/index.ts'
import { INPUT_CLASSES } from '../../components/ui/Input.tsx'
import { cx } from '../../lib/cx.ts'
import { businessKeys } from './queries.ts'
import { REASON_MAX, ACTIONS } from './business-actions.ts'
import type { Action } from './business-actions.ts'

export function ActionDialog({
  business,
  action,
  onClose,
}: {
  readonly business: Business
  readonly action: Action
  readonly onClose: () => void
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
