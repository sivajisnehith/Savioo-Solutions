// Staff login: email + password, then an authenticator (or recovery) code.
// The pending login ID stays in memory; it never goes into the URL.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { PendingLogin } from '../../api/types'
import { Alert, Button, Field, Input, PasswordInput } from '../../components/ui'
import { safeNextPath } from '../../lib/safeNext'
import { useStartSession } from '../session/session'
import { AuthLayout } from './AuthLayout'
import { maskEmail, normaliseCode, TOTP_LENGTH, type CodeKind } from './auth-format'
import { CodeInput } from './CodeInput'

/** Messages a link may ask for (?reason=...). Fixed texts: the URL cannot inject words. */
const REASONS = {
  expired: { tone: 'info', title: 'Your session ended. Log in again to continue.' },
  'logged-out': { tone: 'info', title: 'You have logged out.' },
  'setup-done': { tone: 'success', title: 'Your account is ready. Log in.' },
  'password-reset': {
    tone: 'success',
    title: 'Your password is changed. Log in with it and a code from your authenticator app.',
  },
} as const

type Notice = { tone: 'info' | 'success' | 'danger'; title: string }

export function LoginPage() {
  const [params] = useSearchParams()
  const reason = params.get('reason')
  const initial = reason && reason in REASONS ? REASONS[reason as keyof typeof REASONS] : null
  const [pending, setPending] = useState<{ login: PendingLogin; email: string } | null>(null)
  const [notice, setNotice] = useState<Notice | null>(initial)
  const queryClient = useQueryClient()
  // Whoever logs in next must see nothing of the previous session. Done here, once the
  // old pages are gone, so nothing on screen refetches into a loop.
  useEffect(() => {
    queryClient.clear()
  }, [queryClient])

  if (pending) {
    return (
      <CodeStep
        pending={pending.login}
        email={pending.email}
        next={safeNextPath(params.get('next'))}
        onRestart={(message) => {
          setPending(null)
          setNotice(message ? { tone: 'info', title: message } : null)
        }}
      />
    )
  }
  return (
    <PasswordStep
      notice={notice}
      onPending={(login, email) => {
        setNotice(null)
        setPending({ login, email })
      }}
    />
  )
}

// --- step 1: email and password ---------------------------------------------------------

const passwordSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
})
type PasswordValues = z.infer<typeof passwordSchema>

function PasswordStep({
  notice,
  onPending,
}: {
  notice: Notice | null
  onPending: (login: PendingLogin, email: string) => void
}) {
  const [failure, setFailure] = useState<Notice | null>(null)
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  // Carried to "Forgot password?", so the email is not typed twice (WCAG 3.3.7).
  const typedEmail = useWatch({ control: form.control, name: 'email' })
  const login = useMutation({
    mutationFn: (values: PasswordValues) => api.post('/auth/password/login', values),
  })
  // A single-purpose page: start in the email field.
  useEffect(() => {
    form.setFocus('email')
  }, [form])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      onPending(await login.mutateAsync(values), values.email)
    } catch (error) {
      // Keep the email, clear the password (patterns §1), and say what happened.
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

  const shown = failure ?? notice
  return (
    <AuthLayout title="Log in" description="Use your Vaani staff account.">
      {shown && <Alert tone={shown.tone} title={shown.title} />}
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
          Continue
        </Button>
      </form>
      <Link
        to="/forgot"
        state={{ email: typedEmail.trim() }}
        className="inline-flex min-h-7 items-center self-start font-medium text-link hover:underline"
      >
        Forgot password?
      </Link>
    </AuthLayout>
  )
}

// --- step 2: authenticator or recovery code ---------------------------------------------

function CodeStep({
  pending,
  email,
  next,
  onRestart,
}: {
  pending: PendingLogin
  email: string
  next: string
  onRestart: (message?: string) => void
}) {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const [kind, setKind] = useState<CodeKind>('totp')
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [failure, setFailure] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const verify = useMutation({
    mutationFn: (value: string) =>
      api.post('/auth/second-factor/verify', { pending_id: pending.pending_id, code: value }),
  })

  // A single-purpose page: start in the code field.
  useEffect(() => {
    input.current?.focus()
  }, [])

  async function send(raw: string) {
    const value = normaliseCode(kind, raw)
    if (!value) {
      setFieldError(kind === 'totp' ? 'Enter the 6-digit code.' : 'Enter a recovery code.')
      return
    }
    setFieldError(undefined)
    setFailure(null)
    try {
      startSession(await verify.mutateAsync(value))
      await navigate(next, { replace: true })
    } catch (error) {
      if (isApiError(error, 'OTP_EXPIRED')) {
        onRestart('That took too long. Enter your password again.')
        return
      }
      setCode('')
      if (isApiError(error, 'OTP_INVALID')) {
        setFieldError(
          kind === 'totp'
            ? 'That code is not right. Enter the current code from your app.'
            : 'That recovery code is not right, or it was used before.',
        )
      } else {
        setFailure(errorMessage(error))
      }
      input.current?.focus()
    }
  }

  function onChange(value: string) {
    setCode(value)
    // A whole authenticator code: send it without waiting for the button.
    if (
      kind === 'totp' &&
      !verify.isPending &&
      normaliseCode('totp', value).length === TOTP_LENGTH
    ) {
      void send(value)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!verify.isPending) void send(code)
  }

  const totp = kind === 'totp'
  return (
    <AuthLayout
      title={totp ? 'Enter your code' : 'Use a recovery code'}
      description={
        totp
          ? 'Open your authenticator app and enter the 6-digit code for Vaani.'
          : 'Enter one of the recovery codes you saved when you set up your account. Each code works once.'
      }
    >
      <p className="text-text-muted">
        Logging in as <span className="font-medium text-text">{maskEmail(email)}</span>.{' '}
        <button
          type="button"
          onClick={() => onRestart()}
          className="font-medium text-link hover:underline"
        >
          Not you? Start over
        </button>
      </p>
      {failure && <Alert tone="danger" title={failure} />}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field
          label={totp ? 'Authenticator code' : 'Recovery code'}
          hint={totp ? undefined : 'Looks like abcde-fghjk.'}
          error={fieldError}
        >
          {(control) => (
            <CodeInput {...control} ref={input} kind={kind} value={code} onChange={onChange} />
          )}
        </Field>
        <Button type="submit" variant="primary" size="lg" loading={verify.isPending}>
          Log in
        </Button>
      </form>
      <button
        type="button"
        onClick={() => {
          setKind(totp ? 'recovery' : 'totp')
          setCode('')
          setFieldError(undefined)
          setFailure(null)
          input.current?.focus()
        }}
        className="self-start font-medium text-link hover:underline"
      >
        {totp ? 'Use a recovery code instead' : 'Use your authenticator app instead'}
      </button>
    </AuthLayout>
  )
}
