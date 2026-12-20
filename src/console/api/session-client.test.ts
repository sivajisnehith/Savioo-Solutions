import { http, HttpResponse } from 'msw'
import { parseApiOrigin } from '../../config/api-origin.ts'
import { describe, expect, it } from 'vitest'
import { apiUrl, server } from '../test/msw/server.ts'
import { createApiClient } from './client.ts'

describe('API client session ownership', () => {
  it('isolates tokens between clients and clears only the signed-out client', async () => {
    const tokens: Array<string | null> = []
    server.use(
      http.post(apiUrl('/auth/logout'), ({ request }) => {
        tokens.push(request.headers.get('X-CSRF-Token'))
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const first = createApiClient()
    const second = createApiClient()
    first.setSession({ csrf_token: 'first-token' })
    second.setSession({ csrf_token: 'second-token' })

    await first.post('/auth/logout')
    await second.post('/auth/logout')
    first.setSession(null)
    await first.post('/auth/logout')
    await second.post('/auth/logout')

    expect(tokens).toEqual(['first-token', 'second-token', null, 'second-token'])
  })

  it('uses the injected transport with included credentials and the original JSON body', async () => {
    const requests: Array<RequestInit | undefined> = []
    const client = createApiClient({
      fetch: (_input, init) => {
        requests.push(init)
        return Promise.resolve(new Response(null, { status: 204 }))
      },
    })
    const body = { email: 'admin@example.test', password: 'sample-password' }
    await client.post('/auth/password/login', body)

    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(body),
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    })
  })
})

describe('API origin', () => {
  it('uses same-origin requests until a backend origin is configured', () => {
    expect(parseApiOrigin(undefined)).toBe('')
    expect(parseApiOrigin('')).toBe('')
  })

  it('accepts only a bare HTTPS origin', () => {
    expect(parseApiOrigin('https://api.savioo.in')).toBe('https://api.savioo.in')
    for (const value of [
      'http://api.savioo.in',
      'https://api.savioo.in/path',
      'https://api.savioo.in/',
      'https://user@api.savioo.in',
    ]) {
      expect(() => parseApiOrigin(value)).toThrow('VITE_API_ORIGIN must be a bare HTTPS origin')
    }
  })
})
