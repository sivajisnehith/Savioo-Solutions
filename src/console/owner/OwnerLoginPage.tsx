import { Link } from 'react-router'
import { API_ORIGIN } from '../../config/api-origin.ts'
import { API_BASE } from '../api/client.ts'
import {
  Alert,
  Button,
  buttonClasses,
  Field,
  Input,
  PasswordInput,
} from '../components/ui/index.ts'
import { AuthLayout } from '../features/auth/AuthLayout.tsx'
import { GoogleMark } from './GoogleMark.tsx'
import { OWNER_HELP } from './owner-text.ts'
import { useOwnerLogin } from './useOwnerLogin.ts'

export function OwnerLoginPage() {
  const { form, typedEmail, login, submit, shown } = useOwnerLogin()

  return (
    <AuthLayout
      title="Log in"
      description="Start calls for your business and read how they went."
      owner
      footer={OWNER_HELP}
    >
      {shown && <Alert tone={shown.tone} title={shown.title} />}
      {/* A plain link: the browser goes to Google and back, no request from this page. */}
      <a
        href={`${API_ORIGIN}${API_BASE}/auth/google/start`}
        className={buttonClasses('secondary', 'lg')}
      >
        <GoogleMark />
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
        <div className="relative">
          <Field label="Password" error={form.formState.errors.password?.message}>
            {(control) => (
              <PasswordInput
                {...control}
                {...form.register('password')}
                autoComplete="current-password"
              />
            )}
          </Field>
          <Link
            to="/forgot"
            // The email typed so far goes along, so it is not asked for twice (WCAG 3.3.7).
            state={{ email: typedEmail.trim() }}
            className="auth-forgot"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="primary" size="lg" loading={login.isPending}>
          Log in
        </Button>
      </form>
      <p className="text-center text-text-muted">
        New to Savioo? {/* A plain link: the website is outside this app's router. */}
        <a href="/#book-a-pilot" className="font-semibold text-link hover:underline">
          Book a Pilot
        </a>
      </p>
    </AuthLayout>
  )
}
