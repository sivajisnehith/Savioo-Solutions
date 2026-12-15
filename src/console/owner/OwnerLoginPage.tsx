// Owner login at /app/login (Phase 3 step F-1): "Continue with Google", or email and
// password. No second factor for owners (plan E4). Google sends people back here with
// ?google_error= when sign-in did not work.
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { api, API_BASE } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import {
  Alert,
  Button,
  buttonClasses,
  Field,
  Input,
  OWNER_APP_NAME,
  PasswordInput,
} from '../components/ui'
import { AuthLayout } from '../features/auth/AuthLayout'
import { useStartSession } from '../features/session/session'
import { safeNextPath } from '../lib/safeNext'
import { OWNER_HELP, OWNER_LINK } from './owner-text'

type Notice = { tone: 'info' | 'success' | 'danger'; title: string }

/** Fixed texts for the messages a link may ask for: the URL cannot inject words. */
const REASONS: Record<string, Notice> = {
  expired: { tone: 'info', title: 'Your session ended. Log in again to continue.' },
  'logged-out': { tone: 'info', title: 'You have logged out.' },
}

/** What went wrong with Google (backend GoogleFailure), and what to do. */
const GOOGLE_ERRORS: Record<string, Notice> = {
  cancelled: {
    tone: 'info',
    title: 'Google sign-in was cancelled. Try again, or use your password.',
  },
  expired: { tone: 'danger', title: 'That took too long. Try "Continue with Google" again.' },
  failed: {
    tone: 'danger',
    title: 'Google sign-in did not work. Try again, or log in with your password.',
  },
  no_account: {
    tone: 'danger',
    title:
      'There is no Vaani account for that Google account. Use the Google account with the email your Savioo contact added, or log in with your password.',
  },
  unavailable: {
    tone: 'info',
    title: 'Google sign-in is not available right now. Log in with your email and password.',
  },
}

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
})
type Values = z.infer<typeof schema>

export function OwnerLoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const startSession = useStartSession()
  const queryClient = useQueryClient()
  const reason = params.get('reason')
  const googleError = params.get('google_error')
  const initial =
    (googleError ? (GOOGLE_ERRORS[googleError] ?? GOOGLE_ERRORS.failed) : null) ??
    (reason ? (REASONS[reason] ?? null) : null)
  const [failure, setFailure] = useState<Notice | null>(null)

  // Whoever logs in next must see nothing of the previous session.
  useEffect(() => {
    queryClient.clear()
  }, [queryClient])

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const typedEmail = useWatch({ control: form.control, name: 'email' })
  const login = useMutation({
    mutationFn: (values: Values) => api.post('/auth/owner/login', values),
  })

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      startSession(await login.mutateAsync(values))
      await navigate(safeNextPath(params.get('next')), { replace: true })
    } catch (error) {
      form.resetField('password')
      if (isApiError(error, 'VALIDATION_FAILED')) {
        for (const [name, message] of Object.entries(error.fieldErrors)) {
          if (name === 'email' || name === 'password') form.setError(name, { message })
        }
      }
      setFailure({ tone: 'danger', title: errorMessage(error) })
      form.setFocus('password')
    }
  })

  const shown = failure ?? initial
  return (
    <AuthLayout
      title="Log in"
      description="Start calls for your business and read how they went."
      appName={OWNER_APP_NAME}
      footer={OWNER_HELP}
    >
      {shown && <Alert tone={shown.tone} title={shown.title} />}
      {/* A plain link: the browser goes to Google and back, no request from this page. */}
      <a href={`${API_BASE}/auth/google/start`} className={buttonClasses('secondary', 'lg')}>
        Continue with Google
      </a>
      <div className="flex items-center gap-3 text-sm text-text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <Field label="Email" error={form.formState.errors.email?.message}>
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
        <Field label="Password" error={form.formState.errors.password?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('password')}
              autoComplete="current-password"
            />
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={login.isPending}>
          Log in
        </Button>
      </form>
      <Link
        to="/forgot"
        // The email typed so far goes along, so it is not asked for twice (WCAG 3.3.7).
        state={{ email: typedEmail.trim() }}
        className={OWNER_LINK}
      >
        Forgot password?
      </Link>
    </AuthLayout>
  )
}
