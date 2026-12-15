// /app/setup#token=... : an owner sets their password from a one-time link, either the
// first one (staff sent it on WhatsApp) or a new one (a reset link from their email or
// their Savioo contact). Then they are logged in. The token is read from the fragment
// (never sent to servers or logs), removed from the address bar at once, and kept in
// memory only.
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { Check } from 'lucide-react'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import type { OwnerSetupInfo } from '../api/types'
import { Alert, Button, Field, OWNER_APP_NAME, PasswordInput, Skeleton } from '../components/ui'
import { AuthLayout } from '../features/auth/AuthLayout'
import { PASSWORD_MAX, PASSWORD_MIN, readSetupToken } from '../features/auth/auth-format'
import { useStartSession } from '../features/session/session'
import { cx } from '../lib/cx'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { OWNER_HELP, OWNER_LINK } from './owner-text'

export function OwnerSetupPage() {
  // Read once, before the effect below wipes it from the address bar.
  const [token] = useState(() => readSetupToken(window.location.hash))
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  const info = useQuery({
    queryKey: ['owner-setup', 'inspect', token],
    queryFn: () => api.post('/auth/owner/setup/inspect', { token: token ?? '' }),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const slow = useDelayedFlag(info.isPending && token !== null)

  if (token === null || isApiError(info.error, 'NOT_FOUND')) return <DeadLink />
  if (info.isError) {
    return (
      <AuthLayout title="Checking your link" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
        <Alert
          tone="danger"
          title={errorMessage(info.error)}
          action={
            <Button size="sm" onClick={() => void info.refetch()}>
              Try again
            </Button>
          }
        />
      </AuthLayout>
    )
  }
  if (info.isPending) {
    return (
      <AuthLayout title="Checking your link" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
        {slow && <Skeleton className="h-24" />}
      </AuthLayout>
    )
  }
  return <PasswordForm token={token} who={info.data} />
}

function DeadLink() {
  return (
    <AuthLayout title="This link does not work" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
      <Alert
        tone="danger"
        title="This link was already used, has expired, or a newer link replaced it."
      />
      <p className="text-text-muted">
        Ask for a new link by email, or ask your Savioo contact to send you one.
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Link to="/forgot" className={OWNER_LINK}>
          Get a new link
        </Link>
        <Link to="/login" className={OWNER_LINK}>
          Back to log in
        </Link>
      </div>
    </AuthLayout>
  )
}

const schema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
})
type Values = z.infer<typeof schema>

function PasswordForm({ token, who }: { token: string; who: OwnerSetupInfo }) {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const [failure, setFailure] = useState<string | null>(null)
  const [dead, setDead] = useState(false)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { password: '' },
  })
  const value = useWatch({ control: form.control, name: 'password' })
  const complete = useMutation({
    mutationFn: (values: Values) =>
      api.post('/auth/owner/setup/complete', { token, password: values.password }),
  })
  useEffect(() => {
    form.setFocus('password')
  }, [form])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      startSession(await complete.mutateAsync(values))
      await navigate('/', { replace: true })
    } catch (error) {
      if (isApiError(error, 'NOT_FOUND')) {
        setDead(true)
        return
      }
      const fieldError = isApiError(error, 'VALIDATION_FAILED')
        ? error.fieldErrors.password
        : undefined
      if (fieldError) form.setError('password', { message: fieldError })
      else setFailure(errorMessage(error))
      form.setFocus('password')
    }
  })

  if (dead) return <DeadLink />
  // A new password replaces one the owner already has (forgotten, or by Google only).
  const replacing = who.purpose === 'reset' || who.password_set
  const long = value.length >= PASSWORD_MIN
  return (
    <AuthLayout
      title={replacing ? 'Choose a new password' : 'Choose your password'}
      description={
        replacing
          ? 'Then you are logged in. Your other devices are logged out.'
          : 'You use it with your email to log in.'
      }
      appName={OWNER_APP_NAME}
      footer={OWNER_HELP}
    >
      <p className="text-text-muted">
        For <span className="font-medium text-text">{who.display_name}</span> ({who.email}).
      </p>
      {failure && <Alert tone="danger" title={failure} />}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Lets password managers save the new password under the right email. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={who.email}
          readOnly
          hidden
        />
        <Field
          label="New password"
          error={form.formState.errors.password?.message}
          hint={
            <span className={cx('inline-flex items-center gap-1', long && 'text-success-fg')}>
              {long && <Check aria-hidden="true" className="size-3.5" />}
              At least {PASSWORD_MIN} characters
            </span>
          }
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('password')}
              autoComplete="new-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={complete.isPending}>
          Save and log in
        </Button>
      </form>
    </AuthLayout>
  )
}
