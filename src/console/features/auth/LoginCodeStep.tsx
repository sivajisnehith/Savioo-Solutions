import { Alert } from '../../components/ui/Alert.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Field } from '../../components/ui/Field.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import { maskEmail } from './auth-format.ts'
import { CodeInput } from './CodeInput.tsx'
import { useLoginCode, type LoginCodeProps } from './useLoginCode.ts'

function LoginCodeForm({ state }: { readonly state: ReturnType<typeof useLoginCode> }) {
  const { kind, code, input, fieldError, verify, handleChange, handleSubmit } = state
  const totp = kind === 'totp'
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field
        label={totp ? 'Authenticator code' : 'Recovery code'}
        hint={totp ? undefined : 'Looks like abcde-fghjk.'}
        error={fieldError}
      >
        {(control) => (
          <CodeInput {...control} ref={input} kind={kind} value={code} onChange={handleChange} />
        )}
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={verify.isPending}>
        Log in
      </Button>
    </form>
  )
}

export function LoginCodeStep(props: LoginCodeProps) {
  const state = useLoginCode(props)
  const { kind, failure, handleSwitch } = state
  const { email, onRestart } = props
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
      <LoginCodeForm state={state} />
      <button
        type="button"
        onClick={handleSwitch}
        className="self-start font-medium text-link hover:underline"
      >
        {totp ? 'Use a recovery code instead' : 'Use your authenticator app instead'}
      </button>
    </AuthLayout>
  )
}
