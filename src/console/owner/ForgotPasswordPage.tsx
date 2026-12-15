// /app/forgot (Phase 3 plan E2): an owner who forgot their password picks one of two ways
// back in: a reset link by email, or a new link from their Savioo contact on WhatsApp.
// The server answers the email request the same way whether or not the address has an
// account, so this page never says which.
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import { Alert, Button, Field, Input, OWNER_APP_NAME } from '../components/ui'
import { AuthLayout } from '../features/auth/AuthLayout'
import { OWNER_HELP, OWNER_LINK } from './owner-text'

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
    mutationFn: (values: Values) => api.post('/auth/password/reset/request', values),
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
      <AuthLayout title="Check your email" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
        <Alert
          tone="success"
          title={`If ${sentTo.email} has a Vaani account, a link to choose a new password is on its way.`}
        />
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-text-muted">
          <li>The link works once, for {sentTo.minutes} minutes.</li>
          <li>Nothing after a few minutes? Look in Spam, or check the email address.</li>
          <li>Your current password keeps working until you use the link.</li>
        </ul>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <button type="button" onClick={() => setSentTo(null)} className={OWNER_LINK}>
            Use a different email
          </button>
          <Link to="/login" className={OWNER_LINK}>
            Back to log in
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      description="There are two ways to choose a new one."
      appName={OWNER_APP_NAME}
      footer={OWNER_HELP}
    >
      <section aria-labelledby="by-email" className="flex flex-col gap-4">
        <h2 id="by-email" className="text-md font-semibold">
          Email me a link
        </h2>
        {emailOff ? (
          <Alert
            tone="info"
            title="We cannot send email right now. Ask your Savioo contact for a new link instead."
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
      </section>
      <section
        aria-labelledby="by-contact"
        className="flex flex-col gap-1.5 border-t border-border pt-5"
      >
        <h2 id="by-contact" className="text-md font-semibold">
          Or ask your Savioo contact
        </h2>
        <p className="text-text-muted">
          They can send you a new link on WhatsApp. It works for 3 days.
        </p>
      </section>
      <Link to="/login" className={OWNER_LINK}>
        Back to log in
      </Link>
    </AuthLayout>
  )
}
