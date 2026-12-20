import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import type { PendingLogin } from '../../api/types.ts'
import { useStartSession } from '../session/session.ts'
import { normaliseCode, TOTP_LENGTH, type CodeKind } from './auth-format.ts'

export type LoginCodeProps = {
  readonly pending: PendingLogin
  readonly email: string
  readonly next: string
  readonly onRestart: (message?: string) => void
}

function useCodeVerification(
  props: LoginCodeProps,
  kind: CodeKind,
  input: RefObject<HTMLInputElement | null>,
  onClear: () => void,
) {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const [fieldError, setFieldError] = useState<string | undefined>()
  const [failure, setFailure] = useState<string | null>(null)
  const verify = useMutation({
    mutationFn: (value: string) =>
      api.post('/auth/second-factor/verify', { pending_id: props.pending.pending_id, code: value }),
  })
  async function handleVerify(value: string) {
    try {
      startSession(await verify.mutateAsync(value))
      await navigate(props.next, { replace: true })
    } catch (error) {
      if (isApiError(error, 'OTP_EXPIRED')) {
        props.onRestart('That took too long. Enter your password again.')
        return
      }
      onClear()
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
  return { verify, handleVerify, fieldError, setFieldError, failure, setFailure }
}

export function useLoginCode(props: LoginCodeProps) {
  const [kind, setKind] = useState<CodeKind>('totp')
  const [code, setCode] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const state = useCodeVerification(props, kind, input, () => setCode(''))
  useEffect(() => {
    input.current?.focus()
  }, [])

  function handleSend(raw: string) {
    const value = normaliseCode(kind, raw)
    if (!value) {
      state.setFieldError(kind === 'totp' ? 'Enter the 6-digit code.' : 'Enter a recovery code.')
      return
    }
    state.setFieldError(undefined)
    state.setFailure(null)
    void state.handleVerify(value)
  }
  function handleChange(value: string) {
    setCode(value)
    if (
      kind === 'totp' &&
      !state.verify.isPending &&
      normaliseCode('totp', value).length === TOTP_LENGTH
    ) {
      handleSend(value)
    }
  }
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!state.verify.isPending) handleSend(code)
  }
  function handleSwitch() {
    setKind(kind === 'totp' ? 'recovery' : 'totp')
    setCode('')
    state.setFieldError(undefined)
    state.setFailure(null)
    input.current?.focus()
  }
  return { ...state, kind, code, input, handleChange, handleSubmit, handleSwitch }
}
