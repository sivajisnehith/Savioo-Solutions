import { useEffect, useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert } from '../../components/ui/Alert.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { DEAD_LINK } from './setup-content.ts'
import { SetupEnrollmentForm } from './SetupEnrollmentForm.tsx'

export function SetupAuthenticatorStep({
  token,
  password,
  onPasswordRejected,
  onDone,
}: {
  readonly token: string
  readonly password: string
  readonly onPasswordRejected: (message: string) => void
  readonly onDone: (codes: string[]) => void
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
    <SetupEnrollmentForm
      token={token}
      password={password}
      enrollment={start.data}
      onPasswordRejected={onPasswordRejected}
      onDone={onDone}
    />
  )
}
