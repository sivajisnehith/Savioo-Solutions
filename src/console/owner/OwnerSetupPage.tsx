import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { errorMessage, isApiError } from '../api/errors.ts'
import { Alert, Button, OWNER_APP_NAME, Skeleton } from '../components/ui/index.ts'
import { AuthLayout } from '../features/auth/AuthLayout.tsx'
import { readSetupToken } from '../features/auth/auth-format.ts'
import { useDelayedFlag } from '../lib/useDelayedFlag.ts'
import { OWNER_HELP } from './owner-text.ts'
import { PasswordForm } from './OwnerSetupPassword.tsx'
import { DeadLink } from './OwnerSetupDeadLink.tsx'

export function OwnerSetupPage() {
  // Read once, before the effect below wipes it from the address bar.
  const [token] = useState(() => readSetupToken(window.location.hash))
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  const info = useQuery({
    queryKey: ['owner-setup', 'inspect', token],
    queryFn: () => api.post('/auth/owner/setup/inspect', { token: token ?? '' }),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const slow = useDelayedFlag(info.isPending && token !== null)

  if (token === null || isApiError(info.error, 'NOT_FOUND')) return <DeadLink />
  if (info.isError) {
    return (
      <AuthLayout title="Checking your link" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
        <Alert
          tone="danger"
          title={errorMessage(info.error)}
          action={
            <Button size="sm" onClick={() => void info.refetch()}>
              Try again
            </Button>
          }
        />
      </AuthLayout>
    )
  }
  if (info.isPending) {
    return (
      <AuthLayout title="Checking your link" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
        {slow && <Skeleton className="h-24" />}
      </AuthLayout>
    )
  }
  return <PasswordForm token={token} who={info.data} />
}
