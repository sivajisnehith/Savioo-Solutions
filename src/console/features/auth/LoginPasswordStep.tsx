import { useEffect, useState } from 'react'
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { z } from 'zod'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import type { PendingLogin } from '../../api/types.ts'
import { Alert } from '../../components/ui/Alert.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Field } from '../../components/ui/Field.tsx'
import { Input } from '../../components/ui/Input.tsx'
import { PasswordInput } from '../../components/ui/PasswordInput.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import type { Notice } from './login-notice.ts'

const passwordSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
})
type PasswordValues = z.infer<typeof passwordSchema>

type Props = {
  readonly notice: Notice | null
  readonly onPending: (login: PendingLogin, email: string) => void
}

function applyPasswordErrors(error: unknown, form: UseFormReturn<PasswordValues>) {
  if (!isApiError(error, 'VALIDATION_FAILED')) return
  for (const [name, message] of Object.entries(error.fieldErrors)) {
    if (name === 'email' || name === 'password') form.setError(name, { message })
  }
}

function usePasswordLogin(onPending: Props['onPending']) {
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
      applyPasswordErrors(error, form)
      setFailure({ tone: 'danger', title: errorMessage(error) })
      form.setFocus('password')
    }
  })

  return { form, typedEmail, login, submit, failure }
}

function PasswordFields({ form }: { readonly form: UseFormReturn<PasswordValues> }) {
  return (
    <>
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
    </>
  )
}

export function LoginPasswordStep({ notice, onPending }: Props) {
  const { form, typedEmail, login, submit, failure } = usePasswordLogin(onPending)
  const shown = failure ?? notice
  return (
    <AuthLayout title="Log in" description="Use your Vaani staff account.">
      {shown && <Alert tone={shown.tone} title={shown.title} />}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <PasswordFields form={form} />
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
