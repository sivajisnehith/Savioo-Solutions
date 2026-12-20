import { http, HttpResponse } from 'msw'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { apiError, apiUrl, server } from '../test/msw/server'
import { auditPage, business, CSRF_TOKEN, staffMe } from '../test/msw/fixtures'
import { createApiClient, idempotent, ifMatch } from './client'
import { ApiError } from './errors'
import type { AuditPage, PendingLogin } from './types'

const login = { email: 'admin@example.test', password: 'correct horse battery' }

describe('api client: types from the contract', () => {
  it('infers results, bodies and query parameters from the OpenAPI file', () => {
    // Checked by the TypeScript compiler (npm run typecheck); never called, so no requests.
    const typeChecks = (api: ReturnType<typeof createApiClient>) => {
      expectTypeOf(
        api.get('/admin/audit', { query: { limit: 10 } }),
      ).resolves.toEqualTypeOf<AuditPage>()
      expectTypeOf(api.post('/auth/password/login', login)).resolves.toEqualTypeOf<PendingLogin>()
      expectTypeOf(api.post('/auth/logout')).resolves.toEqualTypeOf<undefined>()
      // @ts-expect-error not a route in the contract
      void api.get('/admin/nope')
      // @ts-expect-error login needs a body
      void api.post('/auth/password/login')
      // @ts-expect-error a wrong field in the body
      void api.post('/auth/password/login', { email: 'a@b.c', pasword: 'x' })
    }
    expectTypeOf(typeChecks).toBeFunction()
  })
})

describe('api client: requests', () => {
  it('sends JSON and query parameters, skipping empty ones', async () => {
    let seen: URL | undefined
    server.use(
      http.get(apiUrl('/admin/audit'), ({ request }) => {
        seen = new URL(request.url)
        return HttpResponse.json(auditPage)
      }),
    )
    const page = await createApiClient().get('/admin/audit', {
      query: { limit: 10, action: undefined, cursor: null },
    })
    expect(page).toEqual(auditPage)
    expect(seen?.search).toBe('?limit=10')
  })

  it('says which app sent each request, so each app reads only its own login', async () => {
    let app: string | null = null
    server.use(
      http.get(apiUrl('/admin/audit'), ({ request }) => {
        app = request.headers.get('X-Vaani-App')
        return HttpResponse.json(auditPage)
      }),
    )
    await createApiClient().get('/admin/audit', {})
    expect(app).toBe('staff') // tests run at /, which is not the owner app
  })

  it('returns undefined for 204 No Content', async () => {
    const api = createApiClient()
    api.setSession(staffMe)
    await expect(api.post('/auth/logout')).resolves.toBeUndefined()
  })

  it('sends the CSRF token on changes only, after a session is known', async () => {
    const tokens: Array<string | null> = []
    server.use(
      http.post(apiUrl('/auth/logout'), ({ request }) => {
        tokens.push(request.headers.get('X-CSRF-Token'))
        return new HttpResponse(null, { status: 204 })
      }),
      http.get(apiUrl('/admin/audit'), ({ request }) => {
        tokens.push(request.headers.get('X-CSRF-Token'))
        return HttpResponse.json(auditPage)
      }),
    )
    const api = createApiClient()
    await api.me()
    await api.get('/admin/audit')
    await api.post('/auth/logout')
    expect(tokens).toEqual([null, CSRF_TOKEN])
  })

  it('PATCH and PUT send their headers, and keep them on the CSRF retry', async () => {
    const seen: Array<[string, string | null, string | null]> = []
    let first = true
    const id = business.id
    server.use(
      http.patch(apiUrl(`/admin/businesses/${id}`), async ({ request }) => {
        seen.push([
          request.method,
          request.headers.get('If-Match'),
          request.headers.get('X-CSRF-Token'),
        ])
        if (first) {
          first = false
          return apiError(403, 'CSRF_FAILED', 'Your session needs refreshing. Try again.')
        }
        return HttpResponse.json({ ...business, ...((await request.json()) as object) })
      }),
      http.put(apiUrl(`/admin/businesses/${id}/rate-plan`), ({ request }) => {
        seen.push([request.method, request.headers.get('If-Match'), null])
        return HttpResponse.json({ current: null, history: [] })
      }),
    )
    const api = createApiClient()
    api.setSession({ csrf_token: 'stale-token' })
    const saved = await api.patch(
      '/admin/businesses/{business_id}',
      { display_name: 'Renamed' },
      { path: { business_id: id }, headers: ifMatch(business) },
    )
    expect(saved.display_name).toBe('Renamed')
    await api.put(
      '/admin/businesses/{business_id}/rate-plan',
      { rate_plan_id: id },
      { path: { business_id: id } },
    )
    const tag = `"${business.updated_at}"`
    expect(seen).toEqual([
      ['PATCH', tag, 'stale-token'],
      ['PATCH', tag, CSRF_TOKEN],
      ['PUT', null, null],
    ])
  })

  it('refuses a path whose placeholder was not filled in', async () => {
    const api = createApiClient()
    await expect(
      api.get('/admin/businesses/{business_id}', { path: {} as { business_id: string } }),
    ).rejects.toThrow('Path not filled in')
  })

  it('URL-encodes path values', async () => {
    let seen = ''
    server.use(
      http.get(apiUrl('/admin/businesses/:id'), ({ request }) => {
        seen = new URL(request.url).pathname
        return HttpResponse.json(business)
      }),
    )
    await createApiClient().get('/admin/businesses/{business_id}', {
      path: { business_id: 'a/b?c' },
    })
    expect(seen).toBe('/api/v1/admin/businesses/a%2Fb%3Fc')
  })

  it('creates carry an Idempotency-Key', async () => {
    let key: string | null = null
    server.use(
      http.post(apiUrl('/admin/businesses'), ({ request }) => {
        key = request.headers.get('Idempotency-Key')
        return HttpResponse.json(business, { status: 201 })
      }),
    )
    await createApiClient().post(
      '/admin/businesses',
      {
        display_name: 'Example Kirana',
        timezone: 'Asia/Kolkata',
        calling_window_start: '10:00',
        calling_window_end: '19:00',
        daily_call_cap: 30,
        max_call_seconds: 300,
      },
      { headers: idempotent('5f1d8a7c-2e3b-4c9d-8f6a-1b2c3d4e5f60') },
    )
    expect(key).toBe('5f1d8a7c-2e3b-4c9d-8f6a-1b2c3d4e5f60')
  })

  it('on CSRF_FAILED fetches a fresh token and retries once', async () => {
    let attempts = 0
    server.use(
      http.post(apiUrl('/auth/logout'), ({ request }) => {
        attempts += 1
        return request.headers.get('X-CSRF-Token') === CSRF_TOKEN
          ? new HttpResponse(null, { status: 204 })
          : apiError(403, 'CSRF_FAILED', 'Your session needs refreshing. Try again.')
      }),
    )
    const api = createApiClient()
    api.setSession({ csrf_token: 'stale-token' })
    await expect(api.post('/auth/logout')).resolves.toBeUndefined()
    expect(attempts).toBe(2)
  })

  it('retries a CSRF failure only once', async () => {
    let attempts = 0
    server.use(
      http.post(apiUrl('/auth/logout'), () => {
        attempts += 1
        return apiError(403, 'CSRF_FAILED', 'Your session needs refreshing. Try again.')
      }),
    )
    await expect(createApiClient().post('/auth/logout')).rejects.toMatchObject({
      code: 'CSRF_FAILED',
    })
    expect(attempts).toBe(2)
  })

  it('when refreshing finds the session gone, reports UNAUTHENTICATED', async () => {
    server.use(
      http.post(apiUrl('/auth/logout'), () => apiError(403, 'CSRF_FAILED', 'Refresh.')),
      http.get(apiUrl('/me'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')),
    )
    await expect(createApiClient().post('/auth/logout')).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      status: 401,
    })
  })
})

describe('api client: errors', () => {
  it('reads the error envelope: code, message, field errors, request ID', async () => {
    server.use(
      http.post(apiUrl('/auth/password/login'), () =>
        apiError(422, 'VALIDATION_FAILED', 'Some fields are not valid.', {
          fields: { email: 'Enter an email address.' },
        }),
      ),
    )
    const error = await createApiClient()
      .post('/auth/password/login', login)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      message: 'Some fields are not valid.',
      fieldErrors: { email: 'Enter an email address.' },
      requestId: 'req-test-0001',
    })
  })

  it('reads how long to wait when rate limited', async () => {
    server.use(
      http.post(apiUrl('/auth/password/login'), () =>
        apiError(429, 'RATE_LIMITED', 'Too many requests.', { retry_after_seconds: 42 }),
      ),
    )
    await expect(createApiClient().post('/auth/password/login', login)).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      retryAfterSeconds: 42,
    })
  })

  it('turns a non-JSON error page (a proxy) into a safe error with the request ID', async () => {
    server.use(
      http.get(apiUrl('/admin/audit'), () =>
        HttpResponse.text('<html>502 Bad Gateway</html>', {
          status: 502,
          headers: { 'X-Request-ID': 'req-proxy' },
        }),
      ),
    )
    const error = await createApiClient()
      .get('/admin/audit')
      .catch((e: unknown) => e)
    expect(error).toMatchObject({ status: 502, code: 'INTERNAL', requestId: 'req-proxy' })
    expect((error as Error).message).not.toContain('html')
  })

  it('reports an unreachable server as NETWORK', async () => {
    server.use(http.get(apiUrl('/admin/audit'), () => HttpResponse.error()))
    await expect(createApiClient().get('/admin/audit')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK',
      requestId: null,
    })
  })

  it('gives up after the timeout and says so', async () => {
    server.use(http.get(apiUrl('/admin/audit'), () => new Promise<never>(() => {})))
    await expect(createApiClient({ timeoutMs: 50 }).get('/admin/audit')).rejects.toMatchObject({
      code: 'NETWORK',
      message: 'The server took too long to answer. Try again.',
    })
  })

  it('a cancelled request stays a cancellation, not an error to show', async () => {
    server.use(http.get(apiUrl('/admin/audit'), () => new Promise<never>(() => {})))
    const controller = new AbortController()
    const request = createApiClient().get('/admin/audit', { signal: controller.signal })
    controller.abort()
    const error = await request.catch((e: unknown) => e)
    expect(error).not.toBeInstanceOf(ApiError)
    expect((error as Error).name).toBe('AbortError')
  })

  it('a 200 that is not JSON is BAD_RESPONSE', async () => {
    server.use(http.get(apiUrl('/admin/audit'), () => HttpResponse.text('ok')))
    await expect(createApiClient().get('/admin/audit')).rejects.toMatchObject({
      code: 'BAD_RESPONSE',
    })
  })
})
