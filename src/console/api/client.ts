// The one way the web app talks to /api/v1.
// - Paths, query parameters, bodies and results are typed from the generated contract.
// - Session: the HttpOnly cookie travels by itself (same origin); nothing is stored here
//   except the CSRF token, in memory only.
// - Every change (POST/PUT/PATCH/DELETE) sends X-CSRF-Token. On CSRF_FAILED the client
//   fetches a fresh token from GET /me and retries that request once.
// - Every request has a timeout. Failures always arrive as ApiError.
import { ApiError, errorFromResponse, isApiError } from './errors'
import type { Me } from './types'
import { APP_HEADER, appKind } from '../lib/app-kind'
import type { paths } from './schema'

export const API_BASE = '/api/v1'
export const REQUEST_TIMEOUT_MS = 15_000
const CSRF_HEADER = 'X-CSRF-Token'

// --- typing from the contract ------------------------------------------------------------

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'
type StripBase<P> = P extends `${typeof API_BASE}${infer Rest}` ? Rest : never
type ApiPath = StripBase<keyof paths>
type Operation<P extends ApiPath, M extends Method> = NonNullable<
  paths[`${typeof API_BASE}${P}`][M]
>
/** The paths that support method M. */
export type PathFor<M extends Method> = {
  [P in ApiPath]: [Operation<P, M>] extends [never] ? never : P
}[ApiPath]

type SuccessJson<O> = O extends { responses: infer R }
  ? R extends { 200: { content: { 'application/json': infer T } } }
    ? T
    : R extends { 201: { content: { 'application/json': infer T } } }
      ? T
      : R extends { 202: { content: { 'application/json': infer T } } }
        ? T
        : undefined // 204 No Content
  : never
type JsonBody<O> = O extends { requestBody: { content: { 'application/json': infer B } } }
  ? B
  : undefined
type QueryOf<O> = O extends { parameters: { query?: infer Q } } ? NonNullable<Q> : never
type PathOf<O> = O extends { parameters: { path: infer X } }
  ? X extends Record<string, string>
    ? X
    : never
  : never

type QueryValue = string | number | boolean | null | undefined
type Options = { signal?: AbortSignal | undefined }
/** Fills the path's {placeholders}; each value is URL-encoded. */
type PathOption<O> = [PathOf<O>] extends [never] ? { path?: undefined } : { path: PathOf<O> }
type ChangeOptions = Options & {
  path?: Record<string, string> | undefined
  /** E.g. Idempotency-Key on creates, If-Match on edits (see ifMatch). */
  headers?: Record<string, string> | undefined
}

// --- client ------------------------------------------------------------------------------

type ClientConfig = {
  /** Injected in tests; defaults to the browser's fetch at call time. */
  fetch?: typeof fetch
  timeoutMs?: number
}

export type ApiClient = ReturnType<typeof createApiClient>

export function createApiClient(config: ClientConfig = {}) {
  const timeoutMs = config.timeoutMs ?? REQUEST_TIMEOUT_MS
  let csrfToken: string | null = null

  async function send(
    method: Uppercase<Method>,
    path: string,
    init: {
      query?: Record<string, QueryValue>
      body?: unknown
      signal?: AbortSignal | undefined
      headers?: Record<string, string> | undefined
    },
  ): Promise<unknown> {
    const url = new URL(API_BASE + path, window.location.origin)
    // A placeholder left over would send a request to the wrong address: refuse.
    if (/[{}]|%7B|%7D/i.test(url.pathname)) throw new Error(`Path not filled in: ${path}`)
    for (const [key, value] of Object.entries(init.query ?? {})) {
      if (value !== undefined && value !== null && value !== '')
        url.searchParams.set(key, String(value))
    }
    const headers: Record<string, string> = {
      ...init.headers,
      Accept: 'application/json',
      [APP_HEADER]: appKind(),
    }
    if (init.body !== undefined) headers['Content-Type'] = 'application/json'
    if (method !== 'GET' && csrfToken) headers[CSRF_HEADER] = csrfToken

    const timeout = AbortSignal.timeout(timeoutMs)
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout
    let response: Response
    try {
      response = await (config.fetch ?? globalThis.fetch)(url, {
        method,
        headers,
        body: init.body === undefined ? null : JSON.stringify(init.body),
        credentials: 'same-origin',
        signal,
      })
    } catch (error) {
      // The caller cancelled (a query was dropped): let TanStack Query see the abort.
      if (init.signal?.aborted) throw error
      throw new ApiError({
        status: 0,
        code: 'NETWORK',
        message: timeout.aborted
          ? 'The server took too long to answer. Try again.'
          : "Can't reach the server. Check your connection and try again.",
      })
    }

    if (!response.ok) throw await errorFromResponse(response)
    if (response.status === 204) return undefined
    try {
      return await response.json()
    } catch {
      throw new ApiError({
        status: response.status,
        code: 'BAD_RESPONSE',
        message: 'The server sent an answer this page cannot read. Reload and try again.',
        requestId: response.headers.get('X-Request-ID'),
      })
    }
  }

  /** Changes carry the CSRF token; a stale token is refreshed once, then retried. */
  async function change(
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body: unknown,
    options: ChangeOptions,
  ): Promise<unknown> {
    const init = { body, signal: options.signal, headers: options.headers }
    const target = fillPath(path, options.path)
    try {
      return await send(method, target, init)
    } catch (error) {
      if (!isApiError(error, 'CSRF_FAILED')) throw error
      await refreshSession(options.signal) // throws UNAUTHENTICATED if the session ended
      return send(method, target, init)
    }
  }

  async function refreshSession(signal?: AbortSignal): Promise<Me> {
    const me = (await send('GET', '/me', { signal })) as Me
    csrfToken = me.csrf_token
    return me
  }

  return {
    get<P extends PathFor<'get'>>(
      path: P,
      ...[options]: [PathOf<Operation<P, 'get'>>] extends [never]
        ? [options?: Options & { query?: QueryOf<Operation<P, 'get'>> }]
        : [
            options: Options & {
              query?: QueryOf<Operation<P, 'get'>>
              path: PathOf<Operation<P, 'get'>>
            },
          ]
    ): Promise<SuccessJson<Operation<P, 'get'>>> {
      const o = (options ?? {}) as Options & { query?: unknown; path?: Record<string, string> }
      return send('GET', fillPath(path, o.path), {
        query: o.query as Record<string, QueryValue> | undefined,
        signal: o.signal,
      }) as Promise<SuccessJson<Operation<P, 'get'>>>
    },

    post<P extends PathFor<'post'>>(
      path: P,
      ...[body, options = {}]: JsonBody<Operation<P, 'post'>> extends undefined
        ? [PathOf<Operation<P, 'post'>>] extends [never]
          ? [body?: undefined, options?: ChangeOptions & PathOption<Operation<P, 'post'>>]
          : [body: undefined, options: ChangeOptions & PathOption<Operation<P, 'post'>>]
        : [PathOf<Operation<P, 'post'>>] extends [never]
          ? [
              body: JsonBody<Operation<P, 'post'>>,
              options?: ChangeOptions & PathOption<Operation<P, 'post'>>,
            ]
          : [
              body: JsonBody<Operation<P, 'post'>>,
              options: ChangeOptions & PathOption<Operation<P, 'post'>>,
            ]
    ): Promise<SuccessJson<Operation<P, 'post'>>> {
      return change('POST', path, body, options) as Promise<SuccessJson<Operation<P, 'post'>>>
    },

    patch<P extends PathFor<'patch'>>(
      path: P,
      body: JsonBody<Operation<P, 'patch'>>,
      options: ChangeOptions & PathOption<Operation<P, 'patch'>>,
    ): Promise<SuccessJson<Operation<P, 'patch'>>> {
      return change('PATCH', path, body, options) as Promise<SuccessJson<Operation<P, 'patch'>>>
    },

    put<P extends PathFor<'put'>>(
      path: P,
      body: JsonBody<Operation<P, 'put'>>,
      options: ChangeOptions & PathOption<Operation<P, 'put'>>,
    ): Promise<SuccessJson<Operation<P, 'put'>>> {
      return change('PUT', path, body, options) as Promise<SuccessJson<Operation<P, 'put'>>>
    },

    /** GET /me, remembering its CSRF token for later changes. */
    me: refreshSession,

    /** Call with the Me returned by a login, or null after logout. */
    setSession(me: Pick<Me, 'csrf_token'> | null): void {
      csrfToken = me?.csrf_token ?? null
    },
  }
}

/** The app's client. Tests build their own with createApiClient(). */
export const api = createApiClient()

function fillPath(path: string, values: Record<string, string> | undefined): string {
  return path.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values?.[name]
    return value === undefined ? whole : encodeURIComponent(value)
  })
}

/** If-Match for an edit: the version of the resource the person was looking at. The API
 * compares it with the stored updated_at and answers STALE_WRITE if someone saved since. */
export function ifMatch(resource: { updated_at: string }): Record<string, string> {
  return { 'If-Match': `"${resource.updated_at}"` }
}

/** Idempotency-Key for a create: reuse one key per form, so a retried click (or a lost
 * answer) cannot create two. */
export function idempotent(key: string): Record<string, string> {
  return { 'Idempotency-Key': key }
}
