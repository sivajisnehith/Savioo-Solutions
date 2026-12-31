// TanStack Query defaults for the whole app (admin-console-ui react-stack §3).
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isApiError, isTransient, type ApiError } from './errors'

const MAX_QUERY_RETRIES = 2
/** Query meta flag: this query deals with UNAUTHENTICATED itself. */
export const HANDLES_UNAUTHENTICATED = 'handlesUnauthenticated'
const STALE_MS = 30_000
/** A page asks for several things at once, so a quick reader can pass the server's request
 * limit for a moment. A wait this short is waited out; a longer one is shown. */
const MAX_LIMIT_WAIT_S = 5
const MAX_LIMIT_RETRIES = 4
const LIMIT_SPREAD_MS = 1_000

function isShortLimit(error: unknown): error is ApiError {
  return (
    isApiError(error, 'RATE_LIMITED') &&
    error.retryAfterSeconds !== null &&
    error.retryAfterSeconds <= MAX_LIMIT_WAIT_S
  )
}

export function shouldRetryQuery(failures: number, error: unknown): boolean {
  if (isShortLimit(error)) return failures < MAX_LIMIT_RETRIES
  return failures < MAX_QUERY_RETRIES && isTransient(error)
}

/** The server's own wait when it gives one, spread out so the requests that were refused
 * together do not come back together; else 1 s, 2 s, 4 s. */
export function queryRetryDelay(failures: number, error: unknown): number {
  if (isShortLimit(error)) {
    return (error.retryAfterSeconds ?? 0) * 1_000 + Math.random() * LIMIT_SPREAD_MS
  }
  return 1_000 * 2 ** failures
}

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
        // Only what may succeed unchanged: network trouble, 5xx and a short request limit.
        retry: shouldRetryQuery,
        retryDelay: queryRetryDelay,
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
