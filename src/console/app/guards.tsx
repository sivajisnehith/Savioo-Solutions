// Route guards. The API enforces everything; these only avoid showing dead ends.
import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { errorMessage, isApiError } from '../api/errors'
import type { Me } from '../api/types'
import { ErrorState, Forbidden } from '../components/ui'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { can, type AdminPermission } from '../lib/permissions'
import { useMe } from '../features/session/session'
import { useCurrentUser } from '../features/session/current-user'

/** Pages for logged-in staff. Not logged in -> the login page, then back here. */
export function RequireSession({ children }: { children: (me: Me) => ReactNode }) {
  const me = useMe()
  const location = useLocation()
  const slow = useDelayedFlag(me.isPending)

  if (me.isPending) {
    return slow ? <p className="p-8 text-text-muted">Loading…</p> : null
  }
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
  // Staff without the second factor cannot use /admin (the API refuses them too).
  if (me.data.user.user_type !== 'staff') {
    return (
      <div className="p-8">
        <Forbidden what="the staff console" />
      </div>
    )
  }
  return children(me.data)
}

/** A page that needs one permission; otherwise the no-access state, not the page. */
export function RequirePermission({
  permission,
  what,
}: {
  permission: AdminPermission
  what: string
}) {
  const me = useCurrentUser()
  return can(me, permission) ? <Outlet /> : <Forbidden what={what} />
}
