import { useEffect, useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { CircleAlert } from 'lucide-react'
import { api, idempotent } from '../../api/client'
import { isApiError } from '../../api/errors'
import type { CallStarted } from '../../api/types'
import { Alert, Button, Field, Input } from '../../components/ui'
import { formatWait, normalizeIndiaMobile } from './call-format'
import { refusalOf, type Refusal } from './refusals'

const NAME_MAX = 100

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

type FormProps = {
  businessName: string
  onStarted: (started: CallStarted) => void
  /** CALL_ALREADY_ACTIVE: someone else started one (another phone, or Savioo staff). */
  onAlreadyActive: (callId: string) => void
  /** CALL_ALREADY_WAITING: this customer is in the queue already. */
  onAlreadyWaiting: (requestId: string) => void
}

export function StartCallForm({
  businessName,
  onStarted,
  onAlreadyActive,
  onAlreadyWaiting,
}: FormProps) {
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
      <div className="grid items-start gap-5 md:grid-cols-2">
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
      </div>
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
      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={start.isPending}
        className="md:self-start md:px-8"
      >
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
