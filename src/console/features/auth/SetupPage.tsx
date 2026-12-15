// First-time setup from a one-time link: /admin/setup#token=...
// 1 Password · 2 Authenticator · 3 Recovery codes. The token is read from the fragment
// (never sent to servers or logs), removed from the address bar at once, and kept in
// memory only. The password is held in memory until the server accepts it with the code.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { Check, Download } from 'lucide-react'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { Enrollment, SetupInfo } from '../../api/types'
import { Alert, Button, CopyButton, Field, PasswordInput, Skeleton } from '../../components/ui'
import { cx } from '../../lib/cx'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { AuthLayout } from './AuthLayout'
import { groupKey, normaliseCode, PASSWORD_MAX, PASSWORD_MIN, readSetupToken } from './auth-format'
import { CodeInput } from './CodeInput'
import { QrCode } from './QrCode'

const DEAD_LINK = 'This link is invalid, used or expired. Ask your platform admin for a new one.'

export function SetupPage() {
  // Read once, before the effect below wipes it from the address bar.
  const [token] = useState(() => readSetupToken(window.location.hash))
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  const info = useQuery({
    queryKey: ['setup', 'inspect', token],
    queryFn: () => api.post('/auth/setup/inspect', { token: token ?? '' }),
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
      </AuthLayout>
    )
  }
  if (info.isError) {
    return (
      <AuthLayout title="Set up your account">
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
      <AuthLayout title="Set up your account">{slow && <Skeleton className="h-24" />}</AuthLayout>
    )
  }
  return <SetupFlow token={token} who={info.data} />
}

type Step = 'password' | 'authenticator' | 'codes'
const STEPS: Array<{ id: Step; label: string }> = [
  { id: 'password', label: 'Password' },
  { id: 'authenticator', label: 'Authenticator' },
  { id: 'codes', label: 'Recovery codes' },
]

function Stepper({ current }: { current: Step }) {
  const index = STEPS.findIndex((s) => s.id === current)
  return (
    <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {STEPS.map((step, i) => (
        <li
          key={step.id}
          aria-current={i === index ? 'step' : undefined}
          className={cx(
            'flex items-center gap-1.5',
            i === index ? 'font-semibold text-text' : 'text-text-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={cx(
              'inline-flex size-5 items-center justify-center rounded-full border text-xs',
              i < index
                ? 'border-success-border bg-success-bg text-success-fg'
                : i === index
                  ? 'border-link text-link'
                  : 'border-border-strong',
            )}
          >
            {i < index ? <Check className="size-3" /> : i + 1}
          </span>
          {step.label}
          {i < index && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  )
}

function SetupFlow({ token, who }: { token: string; who: SetupInfo }) {
  const [step, setStep] = useState<Step>('password')
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | undefined>()
  const [codes, setCodes] = useState<string[]>([])

  const titles: Record<Step, string> = {
    password: 'Choose a password',
    authenticator: 'Set up your authenticator',
    codes: 'Save your recovery codes',
  }
  return (
    <AuthLayout title={titles[step]}>
      <Stepper current={step} />
      {step === 'password' && (
        <PasswordStep
          who={who}
          initial={password}
          serverError={passwordError}
          onDone={(value) => {
            setPassword(value)
            setPasswordError(undefined)
            setStep('authenticator')
          }}
        />
      )}
      {step === 'authenticator' && (
        <AuthenticatorStep
          token={token}
          password={password}
          onPasswordRejected={(message) => {
            setPasswordError(message)
            setStep('password')
          }}
          onDone={(recoveryCodes) => {
            setPassword('') // no longer needed
            setCodes(recoveryCodes)
            setStep('codes')
          }}
        />
      )}
      {step === 'codes' && <RecoveryCodesStep codes={codes} />}
    </AuthLayout>
  )
}

// --- 1 Password ---------------------------------------------------------------------------

const passwordSchema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
})

function PasswordStep({
  who,
  initial,
  serverError,
  onDone,
}: {
  who: SetupInfo
  initial: string
  serverError: string | undefined
  onDone: (password: string) => void
}) {
  const form = useForm<{ password: string }>({
    resolver: zodResolver(passwordSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { password: initial },
  })
  const value = useWatch({ control: form.control, name: 'password' })
  // A single-purpose step: start in the password field.
  useEffect(() => {
    form.setFocus('password')
  }, [form])
  const long = value.length >= PASSWORD_MIN
  const error = form.formState.errors.password?.message ?? serverError
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => onDone(v.password))}
      className="flex flex-col gap-5"
    >
      <p className="text-text-muted">
        This account is for <span className="font-medium text-text">{who.display_name}</span>
        {who.email && <> ({who.email})</>}.
      </p>
      <Field
        label="New password"
        error={error}
        hint={
          <span className={cx('inline-flex items-center gap-1', long && 'text-success-fg')}>
            {long && <Check aria-hidden="true" className="size-3.5" />}
            At least {PASSWORD_MIN} characters
          </span>
        }
      >
        {(control) => (
          <PasswordInput {...control} {...form.register('password')} autoComplete="new-password" />
        )}
      </Field>
      <Button type="submit" variant="primary" size="lg">
        Continue
      </Button>
    </form>
  )
}

// --- 2 Authenticator ----------------------------------------------------------------------

function AuthenticatorStep({
  token,
  password,
  onPasswordRejected,
  onDone,
}: {
  token: string
  password: string
  onPasswordRejected: (message: string) => void
  onDone: (codes: string[]) => void
}) {
  const start = useMutation({
    mutationFn: () => api.post('/auth/setup/start', { token }),
  })
  const startOnce = useRef(false)
  useEffect(() => {
    // Once per visit to this step (React's development double-run must not call twice).
    if (startOnce.current) return
    startOnce.current = true
    start.mutate()
  }, [start])

  if (start.isError) {
    return (
      <Alert
        tone="danger"
        title={isApiError(start.error, 'NOT_FOUND') ? DEAD_LINK : errorMessage(start.error)}
        action={
          isApiError(start.error, 'NOT_FOUND') ? undefined : (
            <Button size="sm" onClick={() => start.mutate()}>
              Try again
            </Button>
          )
        }
      />
    )
  }
  if (!start.data) return <Skeleton className="h-64" />
  return (
    <EnrolForm
      token={token}
      password={password}
      enrollment={start.data}
      onPasswordRejected={onPasswordRejected}
      onDone={onDone}
    />
  )
}

function EnrolForm({
  token,
  password,
  enrollment,
  onPasswordRejected,
  onDone,
}: {
  token: string
  password: string
  enrollment: Enrollment
  onPasswordRejected: (message: string) => void
  onDone: (codes: string[]) => void
}) {
  const [code, setCode] = useState('')
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [failure, setFailure] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const complete = useMutation({
    mutationFn: (value: string) =>
      api.post('/auth/setup/complete', { token, password, code: value }),
  })

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (complete.isPending) return
    const value = normaliseCode('totp', code)
    if (value.length !== 6) {
      setFieldError('Enter the 6-digit code from your app.')
      input.current?.focus()
      return
    }
    setFieldError(undefined)
    setFailure(null)
    try {
      onDone((await complete.mutateAsync(value)).recovery_codes)
    } catch (error) {
      if (isApiError(error, 'VALIDATION_FAILED') && error.fieldErrors.password) {
        onPasswordRejected(error.fieldErrors.password)
        return
      }
      setCode('')
      if (isApiError(error, 'OTP_INVALID')) {
        setFieldError('That code is not right. Enter the current code from your app.')
      } else {
        setFailure(isApiError(error, 'NOT_FOUND') ? DEAD_LINK : errorMessage(error))
      }
      input.current?.focus()
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <p className="text-text-muted">
        Scan this QR code with an authenticator app, such as Google Authenticator or Microsoft
        Authenticator.
      </p>
      <QrCode value={enrollment.otpauth_uri} />
      <div className="flex flex-col gap-1">
        <p className="text-sm text-text-muted">Can't scan? Enter this key in the app:</p>
        <div className="flex items-center gap-1">
          <code className="font-mono text-base break-all">{groupKey(enrollment.secret)}</code>
          <CopyButton value={enrollment.secret} label="Copy key" />
        </div>
      </div>
      {failure && <Alert tone="danger" title={failure} />}
      <Field
        label="Code from the app"
        hint="Enter the 6-digit code the app shows for Vaani."
        error={fieldError}
      >
        {(control) => (
          <CodeInput {...control} ref={input} kind="totp" value={code} onChange={setCode} />
        )}
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={complete.isPending}>
        Continue
      </Button>
    </form>
  )
}

// --- 3 Recovery codes ---------------------------------------------------------------------

function RecoveryCodesStep({ codes }: { codes: string[] }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  const [showRequired, setShowRequired] = useState(false)
  const confirmErrorId = useId()
  const missing = showRequired && !saved
  const all = codes.join('\n')

  // Leaving before saving them loses them for good: ask the browser to warn.
  useEffect(() => {
    if (saved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saved])

  function download() {
    const blob = new Blob([`Vaani recovery codes. Each code works once.\n\n${all}\n`], {
      type: 'text/plain',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'vaani-recovery-codes.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  function finish(event: FormEvent) {
    event.preventDefault()
    if (!saved) {
      setShowRequired(true)
      return
    }
    void navigate('/login?reason=setup-done', { replace: true })
  }

  return (
    <form noValidate onSubmit={finish} className="flex flex-col gap-5">
      <p className="text-text-muted">
        If you lose your phone, each of these codes lets you log in once. Store them somewhere safe,
        like a password manager. They are shown only now.
      </p>
      <ul
        aria-label="Recovery codes"
        className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-md bg-subtle p-4 font-mono text-base"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <CopyButton value={all} label="Copy all codes" text="Copy all" />
        <Button
          size="sm"
          icon={<Download aria-hidden="true" className="size-4" />}
          onClick={download}
        >
          Download .txt
        </Button>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-2 text-base">
          <input
            type="checkbox"
            checked={saved}
            onChange={(e) => setSaved(e.target.checked)}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? confirmErrorId : undefined}
            className="mt-0.5 size-4 accent-accent"
          />
          I have saved my recovery codes
        </label>
        {missing && (
          <p id={confirmErrorId} className="text-sm text-danger-fg">
            Confirm that you saved the codes.
          </p>
        )}
      </div>
      <Button type="submit" variant="primary" size="lg">
        Finish
      </Button>
    </form>
  )
}
