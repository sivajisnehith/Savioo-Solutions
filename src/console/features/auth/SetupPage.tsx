import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client.ts'
import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert } from '../../components/ui/Alert.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Skeleton } from '../../components/ui/Skeleton.tsx'
import { useDelayedFlag } from '../../lib/useDelayedFlag.ts'
import { AuthLayout } from './AuthLayout.tsx'
import { readSetupToken } from './auth-format.ts'
import { DEAD_LINK } from './setup-content.ts'
import { SetupFlow } from './SetupFlow.tsx'

function useSetupInspection() {
  // Read once, before the effect below wipes it from the address bar.
  const [token] = useState(() => readSetupToken(window.location.hash))
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  const info = useQuery({
    queryKey: ['setup', 'inspect', token],
    queryFn: () => api.post('/auth/setup/inspect', { token: token ?? '' }),
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const slow = useDelayedFlag(info.isPending && token !== null)

  return { token, info, slow }
}

export function SetupPage() {
  const { token, info, slow } = useSetupInspection()
  if (token === null || isApiError(info.error, 'NOT_FOUND')) {
    return (
      <AuthLayout title="This link does not work">
        <Alert tone="danger" title={DEAD_LINK} />
      </AuthLayout>
    )
  }
  if (info.isError) {
    return (
      <AuthLayout title="Set up your account">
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
      <AuthLayout title="Set up your account">{slow && <Skeleton className="h-24" />}</AuthLayout>
    )
  }
  return <SetupFlow token={token} who={info.data} />
}
