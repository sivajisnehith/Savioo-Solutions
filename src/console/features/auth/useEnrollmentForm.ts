import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { normaliseCode, TOTP_LENGTH } from './auth-format.ts'
import { DEAD_LINK } from './setup-content.ts'

export type EnrollmentProps = {
  readonly token: string
  readonly password: string
  readonly onPasswordRejected: (message: string) => void
  readonly onDone: (codes: string[]) => void
}

function useCompleteSetup(
  { token, password, onPasswordRejected, onDone }: EnrollmentProps,
  input: RefObject<HTMLInputElement | null>,
  onClear: () => void,
) {
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [failure, setFailure] = useState<string | null>(null)
  const complete = useMutation({
    mutationFn: (value: string) =>
      api.post('/auth/setup/complete', { token, password, code: value }),
  })
  async function handleSend(value: string) {
    setFieldError(undefined)
    setFailure(null)
    try {
      onDone((await complete.mutateAsync(value)).recovery_codes)
    } catch (error) {
      if (isApiError(error, 'VALIDATION_FAILED') && error.fieldErrors.password) {
        onPasswordRejected(error.fieldErrors.password)
        return
      }
      onClear()
      if (isApiError(error, 'OTP_INVALID')) {
        setFieldError('That code is not right. Enter the current code from your app.')
      } else {
        setFailure(isApiError(error, 'NOT_FOUND') ? DEAD_LINK : errorMessage(error))
      }
      input.current?.focus()
    }
  }
  return { fieldError, setFieldError, failure, complete, handleSend }
}

export function useEnrollmentForm(props: EnrollmentProps) {
  const [code, setCode] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const state = useCompleteSetup(props, input, () => setCode(''))
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (state.complete.isPending) return
    const value = normaliseCode('totp', code)
    if (value.length !== TOTP_LENGTH) {
      state.setFieldError('Enter the 6-digit code from your app.')
      input.current?.focus()
      return
    }
    void state.handleSend(value)
  }
  return { ...state, code, setCode, input, handleSubmit }
}
