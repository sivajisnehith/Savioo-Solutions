// The logged-in session: GET /me, kept in the query cache under one key.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api } from '../../api/client'
import { HANDLES_UNAUTHENTICATED } from '../../api/queryClient'
import type { Me } from '../../api/types'

export const sessionKeys = { me: ['session', 'me'] as const }

const ME_STALE_MS = 5 * 60_000

/** The session for guarded pages. A 401 here is handled by the guard (not "session
 * ended"): it may simply be a first visit. */
export function useMe() {
  return useQuery({
    queryKey: sessionKeys.me,
    queryFn: ({ signal }) => api.me(signal),
    staleTime: ME_STALE_MS,
    retry: false,
    meta: { [HANDLES_UNAUTHENTICATED]: true },
  })
}

/** Store the session a successful login returned, so the shell needs no extra request. */
export function useStartSession(): (me: Me) => void {
  const queryClient = useQueryClient()
  return (me) => {
    api.setSession(me)
    queryClient.setQueryData(sessionKeys.me, me)
  }
}

/** Log out. The session is dropped locally even if the server call fails (it may have
 * ended already); the server forgets it on its own when it expires. The login page
 * clears the cached data once the admin pages are gone (see LoginPage). */
export function useLogout() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    meta: { [HANDLES_UNAUTHENTICATED]: true },
    onSettled: () => {
      api.setSession(null)
      void navigate('/login?reason=logged-out', { replace: true })
    },
  })
}
