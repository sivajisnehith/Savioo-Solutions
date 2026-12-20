import type { Enrollment } from '../../api/types.ts'
import { Alert } from '../../components/ui/Alert.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { CopyButton } from '../../components/ui/CopyButton.tsx'
import { Field } from '../../components/ui/Field.tsx'
import { groupKey } from './auth-format.ts'
import { CodeInput } from './CodeInput.tsx'
import { QrCode } from './QrCode.tsx'
import { useEnrollmentForm, type EnrollmentProps } from './useEnrollmentForm.ts'

export function SetupEnrollmentForm(props: EnrollmentProps & { readonly enrollment: Enrollment }) {
  const { enrollment } = props
  const { code, setCode, input, fieldError, failure, complete, handleSubmit } =
    useEnrollmentForm(props)
  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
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
