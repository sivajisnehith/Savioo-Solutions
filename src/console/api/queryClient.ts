// TanStack Query defaults for the whole app (admin-console-ui react-stack §3).
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isApiError, isTransient } from './errors'

const MAX_QUERY_RETRIES = 2
/** Query meta flag: this query deals with UNAUTHENTICATED itself. */
export const HANDLES_UNAUTHENTICATED = 'handlesUnauthenticated'
const STALE_MS = 30_000

type Options = {
  /** Runs when any request finds the session gone (cookie expired, logged out
   * elsewhere). The app sends the person to the login page from here; the login page
   * then clears the cache (see LoginPage). Clearing here instead would make the pages
   * still on screen refetch, fail again and clear again, in a loop. */
  onSessionEnded: () => void
}

export function createQueryClient({ onSessionEnded }: Options): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => handle(error, query.meta) }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => handle(error, mutation.meta),
    }),
    defaultOptions: {
      queries: {
        staleTime: STALE_MS,
        // Only what may succeed unchanged: network trouble and 5xx. Never 4xx.
        retry: (failures, error) => failures < MAX_QUERY_RETRIES && isTransient(error),
        refetchOnWindowFocus: true,
      },
      // A change is never repeated automatically: it might have happened already.
      mutations: { retry: false },
    },
  })

  function handle(error: unknown, meta: Record<string, unknown> | undefined): void {
    // The session check that guards pages handles its own 401 (a first visit is not an
    // ended session); everything else reports the session as ended.
    if (meta?.[HANDLES_UNAUTHENTICATED] === true) return
    if (!isApiError(error, 'UNAUTHENTICATED')) return
    onSessionEnded()
  }

  return client
}
