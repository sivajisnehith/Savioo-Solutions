// System: platform switches (Phase 3 F-6). One so far: calling, for every business at
// once. Off stops new calls at once (owners are told calling is paused, website leads
// wait); calls in progress go on to their end. Every change asks why, for the audit log.
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import {
  Alert,
  Button,
  ConfirmDialog,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Skeleton,
  StatusBadge,
  useToast,
} from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { callingKey } from './calling-switch'

const REASON_MIN = 3
const REASON_MAX = 200
const LIVE_REFRESH_MS = 10_000

export function SystemPage() {
  const calling = useQuery({
    queryKey: callingKey,
    queryFn: ({ signal }) => api.get('/admin/system/calling', { signal }),
    refetchInterval: LIVE_REFRESH_MS, // the live call count moves on its own
  })
  const slow = useDelayedFlag(calling.isPending)
  return (
    <>
      <PageHeader title="System" description="Switches that act on every business at once." />
      {calling.isPending ? (
        slow && <Skeleton className="h-40 w-full max-w-form" />
      ) : calling.isError ? (
        <ErrorState
          message={errorMessage(calling.error)}
          requestId={isApiError(calling.error) ? (calling.error.requestId ?? undefined) : undefined}
          onRetry={() => void calling.refetch()}
          retrying={calling.isFetching}
        />
      ) : (
        <CallingSwitch state={calling.data} />
      )}
    </>
  )
}

type CallingState = {
  enabled: boolean
  live_calls: number
  updated_at: string | null
  updated_by: string | null
}

function changedBy(by: string | null): string {
  if (!by) return 'never changed'
  if (by === 'admin') return 'by the server admin tool'
  return 'by a staff member'
}

function CallingSwitch({ state }: { state: CallingState }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const turnOn = !state.enabled
  const change = useMutation({
    mutationFn: (why: string) =>
      api.put('/admin/system/calling', { enabled: turnOn, reason: why }, {}),
    onSuccess: (next) => {
      queryClient.setQueryData(callingKey, next)
      setOpen(false)
      setReason('')
      toast({ title: next.enabled ? 'Calling resumed' : 'Calling paused for every business' })
    },
  })

  const confirm = () => {
    const why = reason.trim()
    if (why.length < REASON_MIN) {
      setReasonError(`Say why, in at least ${REASON_MIN} characters.`)
      return
    }
    setReasonError(null)
    change.mutate(why)
  }

  return (
    <section
      aria-labelledby="calling-title"
      className="flex max-w-form flex-col gap-4 rounded-lg border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="calling-title" className="text-md font-semibold">
          Calling
        </h2>
        <StatusBadge tone={state.enabled ? 'success' : 'danger'}>
          {state.enabled ? 'On' : 'Paused'}
        </StatusBadge>
      </div>
      <p className="text-text-muted">
        {state.enabled
          ? 'Owners can start calls and website leads are called, within each business’s hours and limits.'
          : 'No new calls start. Owners are told calling is paused; website leads wait until it resumes.'}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-text-muted">Calls in progress</dt>
        <dd className="tabular-nums">{state.live_calls}</dd>
        <dt className="text-text-muted">Last change</dt>
        <dd>
          {state.updated_at ? `${formatDateTime(state.updated_at)}, ` : ''}
          {changedBy(state.updated_by)}
        </dd>
      </dl>
      <Button
        variant={turnOn ? 'primary' : 'danger'}
        className="self-start"
        onClick={() => {
          change.reset()
          setReasonError(null)
          setOpen(true)
        }}
      >
        {turnOn ? 'Resume calling' : 'Pause all calling'}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={turnOn ? 'Resume calling for every business?' : 'Pause calling for every business?'}
        description={
          turnOn
            ? 'Owners can start calls again and waiting website leads are called.'
            : `No new calls start until someone resumes calling. ${
                state.live_calls === 1
                  ? 'The call in progress goes on to its end.'
                  : state.live_calls > 1
                    ? `The ${state.live_calls} calls in progress go on to their end.`
                    : ''
              }`
        }
        confirmLabel={turnOn ? 'Resume calling' : 'Pause calling'}
        tone={turnOn ? 'primary' : 'danger'}
        onConfirm={confirm}
        pending={change.isPending}
      >
        <Field label="Reason" hint="Kept in the audit log." error={reasonError ?? undefined}>
          {(control) => (
            <Input
              {...control}
              value={reason}
              maxLength={REASON_MAX}
              onChange={(e) => setReason(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  confirm()
                }
              }}
            />
          )}
        </Field>
        {change.isError && <Alert tone="danger" title={errorMessage(change.error)} />}
      </ConfirmDialog>
    </section>
  )
}
