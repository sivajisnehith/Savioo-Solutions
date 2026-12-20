import type { OwnerAccount } from '../api/types.ts'
import { Alert, Button, Field, PasswordInput } from '../components/ui/index.ts'
import { PASSWORD_MIN } from '../features/auth/auth-format.ts'
import { Section } from './AccountSection.tsx'
import { useAccountPassword } from './useAccountPassword.ts'

export function PasswordSection({ account }: { readonly account: OwnerAccount }) {
  const { failure, needsCurrent, form, change, submit } = useAccountPassword({ account })
  return (
    <Section title={needsCurrent ? 'Change password' : 'Set a password'}>
      {!needsCurrent && (
        <p className="text-text-muted">
          Then you can also log in with your email and this password.
        </p>
      )}
      {failure && <Alert tone="danger" title={failure} />}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Lets password managers save the new password under the right email. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={account.email ?? ''}
          readOnly
          hidden
        />
        {needsCurrent && (
          <Field label="Current password" error={form.formState.errors.current?.message}>
            {(control) => (
              <PasswordInput
                {...control}
                {...form.register('current')}
                autoComplete="current-password"
              />
            )}
          </Field>
        )}
        <Field
          label="New password"
          hint={`At least ${PASSWORD_MIN} characters`}
          error={form.formState.errors.next?.message}
        >
          {(control) => (
            <PasswordInput {...control} {...form.register('next')} autoComplete="new-password" />
          )}
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="self-start"
          loading={change.isPending}
        >
          {needsCurrent ? 'Change password' : 'Set password'}
        </Button>
      </form>
    </Section>
  )
}
