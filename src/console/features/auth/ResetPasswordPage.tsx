// /admin/reset#token=...: a new password from the link a staff member asked for by email.
// The token is read from the fragment (never sent to servers or logs), removed from the
// address bar at once and kept in memory. Nobody is logged in here: the next login asks
// for the new password and a code from the authenticator app, which stays the same.
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { Alert, Button, Field, PasswordInput, Skeleton } from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { AuthLayout } from './AuthLayout'
import { PASSWORD_MAX, PASSWORD_MIN, readSetupToken } from './auth-format'

const DEAD_LINK = 'This link is invalid, used or expired. Ask for a new one.'

const schema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
})
type Values = z.infer<typeof schema>

export function ResetPasswordPage() {
  // Read once, before the effect below wipes it from the address bar.
  const [token] = useState(() => readSetupToken(window.location.hash))
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])
  const info = useQuery({
    queryKey: ['staff-reset', 'inspect', token],
    queryFn: () => api.post('/auth/staff/password/reset/inspect', { token: token ?? '' }),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const slow = useDelayedFlag(info.isPending && token !== null)

  if (token === null || isApiError(info.error, 'NOT_FOUND')) {
    return (
      <AuthLayout title="This link does not work">
        <Alert tone="danger" title={DEAD_LINK} />
        <Link
          to="/forgot"
          className="inline-flex min-h-7 items-center self-start font-medium text-link hover:underline"
        >
          Email me a new link
        </Link>
      </AuthLayout>
    )
  }
  if (info.isError) {
    return (
      <AuthLayout title="Choose a new password">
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
      <AuthLayout title="Choose a new password">{slow && <Skeleton className="h-24" />}</AuthLayout>
    )
  }
  return <NewPassword token={token} who={info.data} />
}

function NewPassword({
  token,
  who,
}: {
  token: string
  who: { display_name: string; email: string }
}) {
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched' })
  const reset = useMutation({
    mutationFn: (values: Values) =>
      api.post('/auth/staff/password/reset/complete', { token, password: values.password }),
  })
  useEffect(() => {
    form.setFocus('password')
  }, [form])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      await reset.mutateAsync(values)
      void navigate('/login?reason=password-reset', { replace: true })
    } catch (error) {
      const field = isApiError(error) ? error.fieldErrors.password : undefined
      if (field) form.setError('password', { message: field })
      else setFailure(isApiError(error, 'NOT_FOUND') ? DEAD_LINK : errorMessage(error))
    }
  })

  return (
    <AuthLayout
      title="Choose a new password"
      description={`For ${who.display_name} (${who.email}). You log in with it and a code from your authenticator app.`}
    >
      {failure && <Alert tone="danger" title={failure} />}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* For password managers: which account this new password belongs to. */}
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
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={form.formState.errors.password?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('password')}
              autoComplete="new-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={reset.isPending}>
          Save new password
        </Button>
      </form>
    </AuthLayout>
  )
}
