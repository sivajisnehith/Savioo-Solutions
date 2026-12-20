// /admin/forgot: a staff member who forgot their password asks for a link by email. The
// link replaces only the password; the authenticator stays, so the next login still
// needs a code. The server answers the same whether or not the address has an account,
// so this page never says which. A lost phone is a different problem: an admin resets it.
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { Alert, Button, Field, Input } from '../../components/ui'
import { AuthLayout } from './AuthLayout'

const LINK = 'inline-flex min-h-7 items-center self-start font-medium text-link hover:underline'

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter the email you log in with.')
    .max(254, 'That email is too long.')
    .regex(/^[^@\s]+@[^@\s]+$/, 'Enter an email address, like name@example.com.'),
})
type Values = z.infer<typeof schema>

/** The email the login page passed along, if any (router state is untrusted input). */
function emailFromState(state: unknown): string {
  if (state && typeof state === 'object' && 'email' in state) {
    const email = (state as { email: unknown }).email
    if (typeof email === 'string' && email.length <= 254) return email
  }
  return ''
}

export function ForgotPasswordPage() {
  const location = useLocation()
  const [sentTo, setSentTo] = useState<{ email: string; minutes: number } | null>(null)
  const [emailOff, setEmailOff] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { email: emailFromState(location.state) },
  })
  const request = useMutation({
    mutationFn: (values: Values) => api.post('/auth/staff/password/reset/request', values),
  })
  useEffect(() => {
    form.setFocus('email')
  }, [form])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      const answer = await request.mutateAsync(values)
      setSentTo({ email: values.email, minutes: answer.link_valid_minutes })
    } catch (error) {
      if (isApiError(error, 'EMAIL_UNAVAILABLE')) setEmailOff(true)
      else setFailure(errorMessage(error))
    }
  })

  if (sentTo) {
    return (
      <AuthLayout title="Check your email">
        <Alert
          tone="success"
          title={`If ${sentTo.email} has a staff account, a link to choose a new password is on its way.`}
        />
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-text-muted">
          <li>The link works once, for {sentTo.minutes} minutes.</li>
          <li>Nothing after a few minutes? Look in Spam, or check the email address.</li>
          <li>Your current password keeps working until you use the link.</li>
        </ul>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <button type="button" onClick={() => setSentTo(null)} className={LINK}>
            Use a different email
          </button>
          <Link to="/login" className={LINK}>
            Back to log in
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      description="We email you a link to choose a new one. Your authenticator app stays the same."
    >
      {emailOff ? (
        <Alert
          tone="info"
          title="We cannot send email right now. Ask a platform admin to reset your access."
        />
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          {failure && <Alert tone="danger" title={failure} />}
          <Field
            label="Email"
            hint="The email you log in with."
            error={form.formState.errors.email?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('email')}
                type="email"
                inputSize="lg"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" loading={request.isPending}>
            Email me a link
          </Button>
        </form>
      )}
      <p className="border-t border-border pt-5 text-text-muted">
        Lost the phone with your authenticator app? Ask a platform admin to reset your access.
      </p>
      <Link to="/login" className={LINK}>
        Back to log in
      </Link>
    </AuthLayout>
  )
}
