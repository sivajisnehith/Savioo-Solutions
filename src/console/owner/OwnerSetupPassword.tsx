import { Check } from 'lucide-react'
import type { OwnerSetupInfo } from '../api/types.ts'
import { Alert, Button, Field, OWNER_APP_NAME, PasswordInput } from '../components/ui/index.ts'
import { AuthLayout } from '../features/auth/AuthLayout.tsx'
import { PASSWORD_MIN } from '../features/auth/auth-format.ts'
import { cx } from '../lib/cx.ts'
import { OWNER_HELP } from './owner-text.ts'
import { DeadLink } from './OwnerSetupDeadLink.tsx'
import { useOwnerSetupPassword } from './useOwnerSetupPassword.ts'

export function PasswordForm({
  token,
  who,
}: {
  readonly token: string
  readonly who: OwnerSetupInfo
}) {
  const { failure, dead, form, value, complete, submit } = useOwnerSetupPassword({ token, who })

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
