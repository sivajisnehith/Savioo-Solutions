// The owner app's guard. The API enforces everything (plan E5: a session belongs to one
// kind of user, and each app refuses the other's); this only avoids dead ends.
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { errorMessage, isApiError } from '../api/errors'
import type { Me } from '../api/types'
import { Alert, ErrorState, OWNER_APP_NAME } from '../components/ui'
import { AuthLayout } from '../features/auth/AuthLayout'
import { useMe } from '../features/session/session'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { OWNER_LINK } from './owner-text'

/** Pages for a logged-in owner. Not logged in -> the login page, then back here. */
export function RequireOwner({ children }: { children: (me: Me) => ReactNode }) {
  const me = useMe()
  const location = useLocation()
  const slow = useDelayedFlag(me.isPending)

  if (me.isPending) return slow ? <p className="p-8 text-text-muted">Loading…</p> : null
  if (isApiError(me.error, 'UNAUTHENTICATED')) {
    const next = location.pathname + location.search
    const to = next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`
    return <Navigate to={to} replace />
  }
  if (me.isError) {
    return (
      <div className="p-8">
        <ErrorState
          message={errorMessage(me.error)}
          requestId={isApiError(me.error) ? (me.error.requestId ?? undefined) : undefined}
          onRetry={() => void me.refetch()}
          retrying={me.isFetching}
        />
      </div>
    )
  }
  if (me.data.user.user_type !== 'owner') {
    return (
      <AuthLayout title="This app is for business owners" appName={OWNER_APP_NAME}>
        <Alert
          tone="info"
          title="You are logged in with a staff account."
          action={
            <a href="/admin/" className={OWNER_LINK}>
              Open the staff console
            </a>
          }
        />
      </AuthLayout>
    )
  }
  return children(me.data)
}
