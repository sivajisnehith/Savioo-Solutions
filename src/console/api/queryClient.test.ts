import { http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiError, apiUrl, server } from '../test/msw/server'
import { createApiClient } from './client'
import { ApiError } from './errors'
import { createQueryClient, queryRetryDelay, shouldRetryQuery } from './queryClient'

describe('query client', () => {
  it('when the session ends: calls onSessionEnded once, and leaves clearing to the login page', async () => {
    const onSessionEnded = vi.fn<() => void>()
    const client = createQueryClient({ onSessionEnded })
    client.setQueryData(['secret'], 'visible to the old session')
    server.use(
      http.get(apiUrl('/admin/audit'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')),
    )

    const api = createApiClient()
    await expect(
      client.fetchQuery({ queryKey: ['audit'], queryFn: () => api.get('/admin/audit') }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' })
    expect(onSessionEnded).toHaveBeenCalledOnce()
    // Clearing here would make pages still on screen refetch in a loop.
    expect(client.getQueryData(['secret'])).toBe('visible to the old session')
  })

  it('retries a query on a server error, but not on a client error', async () => {
    const client = createQueryClient({ onSessionEnded: vi.fn<() => void>() })
    client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retryDelay: 0 } })
    const calls = { audit: 0, me: 0 }
    server.use(
      http.get(apiUrl('/admin/audit'), () => {
        calls.audit += 1
        return apiError(503, 'INTERNAL', 'Down.')
      }),
      http.get(apiUrl('/me'), () => {
        calls.me += 1
        return apiError(403, 'FORBIDDEN', 'No.')
      }),
    )
    const api = createApiClient()
    const audit = client.getDefaultOptions().queries
    await expect(
      client.fetchQuery({
        queryKey: ['a'],
        queryFn: () => api.get('/admin/audit'),
        retry: audit?.retry,
      }),
    ).rejects.toMatchObject({ status: 503 })
    await expect(
      client.fetchQuery({ queryKey: ['m'], queryFn: () => api.me(), retry: audit?.retry }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' })
    expect(calls).toEqual({ audit: 3, me: 1 })
  })
})

describe('over the request limit', () => {
  const limited = (retryAfterSeconds: number | null) =>
    new ApiError({ status: 429, code: 'RATE_LIMITED', message: 'Wait.', retryAfterSeconds })

  it('waits as long as the server says, spread out, and gives up in the end', () => {
    expect(shouldRetryQuery(0, limited(1))).toBe(true)
    expect(shouldRetryQuery(4, limited(1))).toBe(false)
    const wait = queryRetryDelay(0, limited(2))
    expect(wait).toBeGreaterThanOrEqual(2_000)
    expect(wait).toBeLessThan(3_000)
  })

  it('shows a long or unknown wait instead of trying again', () => {
    expect(shouldRetryQuery(0, limited(60))).toBe(false)
    expect(shouldRetryQuery(0, limited(null))).toBe(false)
  })

  it('backs off after other failures', () => {
    const down = new ApiError({ status: 503, code: 'INTERNAL', message: 'Down.' })
    expect([0, 1].map((failures) => queryRetryDelay(failures, down))).toEqual([1_000, 2_000])
  })
})
