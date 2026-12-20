import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check } from 'lucide-react'
import type { SetupInfo } from '../../api/types.ts'
import { Button } from '../../components/ui/Button.tsx'
import { Field } from '../../components/ui/Field.tsx'
import { PasswordInput } from '../../components/ui/PasswordInput.tsx'
import { cx } from '../../lib/cx.ts'
import { PASSWORD_MAX, PASSWORD_MIN } from './auth-format.ts'

const passwordSchema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
})

export function SetupPasswordStep({
  who,
  initial,
  serverError,
  onDone,
}: {
  readonly who: SetupInfo
  readonly initial: string
  readonly serverError: string | undefined
  readonly onDone: (password: string) => void
}) {
  const { form, value } = useSetupPassword(initial)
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
      <Field label="New password" error={error} hint={<PasswordHint long={long} />}>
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

function useSetupPassword(initial: string) {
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
  return { form, value }
}

function PasswordHint({ long }: { readonly long: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1', long && 'text-success-fg')}>
      {long && <Check aria-hidden="true" className="size-3.5" />}
      At least {PASSWORD_MIN} characters
    </span>
  )
}
