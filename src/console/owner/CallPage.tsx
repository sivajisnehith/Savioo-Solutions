// Call: an owner rings a customer (Phase 3 F-3), then follows the call on a card until it
// ends (F-4). A call going on when the page opens (also after a refresh) is shown first.
// When the line is busy the call waits in the queue: WaitingCard, then the call's card.
import { useCallback, useEffect, useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { CircleAlert } from 'lucide-react'
import { api, idempotent } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import type { CallStarted, OwnerCall } from '../api/types'
import {
  Alert,
  Button,
  ErrorState,
  Field,
  Input,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
} from '../components/ui'
import { useCurrentUser } from '../features/session/current-user'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { CallCard } from './calls/CallCard'
import { formatWait, normalizeIndiaMobile } from './calls/call-format'
import { callKeys } from './calls/call-queries'
import { refusalOf, type Refusal } from './calls/refusals'
import { WaitingCalls } from './calls/WaitingCalls'
import { WaitingCard } from './calls/WaitingCard'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'

const NAME_MAX = 100

export function CallPage() {
  const me = useCurrentUser()
  const business = activeBusiness(me)
  return (
    <>
      <PageHeader
        title="Call a customer"
        description="Your agent calls them and tells you how it went."
        app={OWNER_APP_NAME}
      />
      {business ? <CallArea businessName={business.display_name} /> : <NoBusiness />}
    </>
  )
}

function CallArea({ businessName }: { businessName: string }) {
  const queryClient = useQueryClient()
  // The call this page follows: the business's live call when the page opens (also after
  // a refresh), or the one just started here. null: the owner chose to call someone else.
  const [following, setFollowing] = useState<string | null | undefined>(undefined)
  // The waiting call this page follows, before it has a call id.
  const [waitingFor, setWaitingFor] = useState<string | null>(null)
  const active = useQuery({
    queryKey: callKeys.active,
    queryFn: ({ signal }) => api.get('/calls/active', { signal }),
    enabled: following === undefined,
  })
  const slow = useDelayedFlag(active.isPending && following === undefined)

  const followStarted = (started: CallStarted) => {
    if (started.call_id) {
      const call = asLiveCall(started, started.call_id)
      queryClient.setQueryData(callKeys.one(call.call_id), call)
      setFollowing(call.call_id)
    } else if (started.request) {
      setWaitingFor(started.request.request_id)
    }
  }
  const followCalled = useCallback((callId: string) => {
    setWaitingFor(null)
    setFollowing(callId)
  }, [])
  const callAnother = () => {
    setWaitingFor(null)
    setFollowing(null)
    void queryClient.invalidateQueries({ queryKey: callKeys.all })
  }

  if (waitingFor) {
    return (
      <WaitingCard
        key={waitingFor}
        requestId={waitingFor}
        onCalled={followCalled}
        onCallAnother={callAnother}
      />
    )
  }
  if (following === undefined) {
    if (active.isPending) return slow ? <Skeleton className="h-64 w-full" /> : null
    if (active.isError) {
      return (
        <ErrorState
          message={errorMessage(active.error)}
          requestId={isApiError(active.error) ? (active.error.requestId ?? undefined) : undefined}
          onRetry={() => void active.refetch()}
          retrying={active.isFetching}
        />
      )
    }
  }
  const callId = following === undefined ? (active.data?.call?.call_id ?? null) : following
  if (callId) return <CallCard key={callId} callId={callId} onCallAnother={callAnother} />
  return (
    <>
      <StartCallForm
        businessName={businessName}
        onStarted={followStarted}
        onAlreadyActive={(id) => setFollowing(id)}
        onAlreadyWaiting={setWaitingFor}
      />
      <WaitingCalls />
    </>
  )
}

// --- the form --------------------------------------------------------------------------------

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the customer's name.")
    .max(NAME_MAX, `Use at most ${NAME_MAX} characters.`),
  phone: z
    .string()
    .refine(
      (value) => normalizeIndiaMobile(value) !== null,
      'Enter an Indian mobile number, e.g. 98765 43210.',
    ),
  consent: z.boolean().refine(Boolean, 'Confirm that the customer agreed to this call.'),
})
type Values = z.infer<typeof schema>

/** The call as GET /calls/active will report it, so the card shows at once. */
function asLiveCall(started: CallStarted, callId: string): OwnerCall {
  return {
    call_id: callId,
    status: started.status,
    outcome: null,
    source: 'owner',
    customer_name: started.customer_name,
    phone_masked: started.phone_masked,
    created_at: started.created_at,
    answered_at: null,
    ended_at: null,
    duration_seconds: null,
    charge_paise: null,
    poll_after_ms: started.poll_after_ms,
  }
}

type FormProps = {
  businessName: string
  onStarted: (started: CallStarted) => void
  /** CALL_ALREADY_ACTIVE: someone else started one (another phone, or Savioo staff). */
  onAlreadyActive: (callId: string) => void
  /** CALL_ALREADY_WAITING: this customer is in the queue already. */
  onAlreadyWaiting: (requestId: string) => void
}

function StartCallForm({ businessName, onStarted, onAlreadyActive, onAlreadyWaiting }: FormProps) {
  const consentId = useId()
  const [refusal, setRefusal] = useState<Refusal | null>(null)
  // One Idempotency-Key per call the owner means to make: a retry after a lost answer
  // finds the call already started instead of ringing the customer twice. Refused
  // requests store nothing, so retrying the same number keeps the key; another number
  // gets a new one, and so does the next call after one started.
  const [intent, setIntent] = useState<{ phone: string; key: string } | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { name: '', phone: '', consent: false },
  })
  const start = useMutation({
    mutationFn: ({ name, phone, key }: { name: string; phone: string; key: string }) =>
      api.post(
        '/calls',
        { customer_name: name, phone, consent: true },
        { headers: idempotent(key) },
      ),
  })

  const submit = form.handleSubmit(async (values) => {
    setRefusal(null)
    let started: CallStarted
    try {
      const phone = normalizeIndiaMobile(values.phone)!
      const key = intent?.phone === phone ? intent.key : crypto.randomUUID()
      setIntent({ phone, key })
      started = await start.mutateAsync({ name: values.name.trim(), phone, key })
    } catch (error) {
      const fields = isApiError(error, 'VALIDATION_FAILED') ? error.fieldErrors : {}
      if (fields.customer_name || fields.phone) {
        if (fields.customer_name) form.setError('name', { message: fields.customer_name })
        if (fields.phone) form.setError('phone', { message: fields.phone })
        form.setFocus(fields.customer_name ? 'name' : 'phone')
        return
      }
      const why = refusalOf(error)
      if (why.activeCallId) {
        onAlreadyActive(why.activeCallId)
        return
      }
      if (why.waitingRequestId) {
        onAlreadyWaiting(why.waitingRequestId)
        return
      }
      setRefusal(why)
      return
    }
    setIntent(null)
    form.reset()
    onStarted(started)
  })

  const consentError = form.formState.errors.consent?.message
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <Field
        label="Customer's name"
        hint="Your agent greets them by it."
        error={form.formState.errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...form.register('name')}
            inputSize="lg"
            autoComplete="off"
            maxLength={NAME_MAX}
          />
        )}
      </Field>
      <Field
        label="Mobile number"
        hint="An Indian mobile, e.g. 98765 43210."
        error={form.formState.errors.phone?.message}
      >
        {(control) => (
          <Input
            {...control}
            {...form.register('phone')}
            inputSize="lg"
            type="tel"
            inputMode="tel"
            autoComplete="off"
          />
        )}
      </Field>
      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 items-start gap-3 text-base sm:min-h-0">
          <input
            type="checkbox"
            {...form.register('consent')}
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? consentId : undefined}
            className="mt-1 size-5 shrink-0 accent-accent"
          />
          <span>The customer agreed to get a call from {businessName}.</span>
        </label>
        {consentError && (
          <p id={consentId} className="flex items-start gap-1.5 text-sm text-danger-fg">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{consentError}</span>
          </p>
        )}
      </div>
      {refusal && <RefusalNotice refusal={refusal} />}
      <Button type="submit" variant="primary" size="lg" loading={start.isPending}>
        {start.isPending ? 'Starting the call…' : 'Call now'}
      </Button>
    </form>
  )
}

function RefusalNotice({ refusal }: { refusal: Refusal }) {
  return (
    <Alert tone={refusal.tone} title={refusal.title}>
      <p>{refusal.text}</p>
      {refusal.retryAfterSeconds !== undefined && <Countdown seconds={refusal.retryAfterSeconds} />}
    </Alert>
  )
}

/** "You can try again in 2 min 5 s", counting down; then "You can try again now". */
function Countdown({ seconds }: { seconds: number }) {
  const [until] = useState(() => Date.now() + seconds * 1000)
  const [now, setNow] = useState(() => Date.now())
  const left = Math.max(0, (until - now) / 1000)
  useEffect(() => {
    if (left <= 0) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [left])
  // Not a live region: a screen reader would read every second. The alert says it once.
  return (
    <p className="font-medium">
      {left > 0 ? `You can try again in ${formatWait(left)}.` : 'You can try again now.'}
    </p>
  )
}
