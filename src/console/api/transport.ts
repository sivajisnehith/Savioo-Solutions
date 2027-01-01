import { API_ORIGIN } from '../../config/api-origin.ts'
import { APP_HEADER, appKind } from '../lib/app-kind.ts'
import { ApiError, errorFromResponse } from './errors.ts'
import { API_BASE, REQUEST_TIMEOUT_MS } from './request-types.ts'
import type { ClientConfig, Method, RequestOptions } from './request-types.ts'

function requestUrl(path: string, query: RequestOptions['query']): URL {
  const url = new URL(API_BASE + path, API_ORIGIN || window.location.origin)
  if (/[{}]|%7B|%7D/i.test(url.pathname)) throw new Error(`Path not filled in: ${path}`)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(key, String(value))
  }
  return url
}

function requestHeaders(method: Uppercase<Method>, init: RequestOptions, csrfToken: string | null) {
  const headers: Record<string, string> = {
    ...init.headers,
    Accept: 'application/json',
    [APP_HEADER]: appKind(),
  }
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken
  return headers
}

async function readResponse(response: Response): Promise<unknown> {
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

/** HTTP mechanics only; session ownership and CSRF retries stay in session-client. */
export function createTransport(config: ClientConfig, getCsrfToken: () => string | null) {
  const timeoutMs = config.timeoutMs ?? REQUEST_TIMEOUT_MS
  return async function send(
    method: Uppercase<Method>,
    path: string,
    init: RequestOptions,
  ): Promise<unknown> {
    const url = requestUrl(path, init.query)
    const headers = requestHeaders(method, init, getCsrfToken())
    const timeout = AbortSignal.timeout(init.timeoutMs ?? timeoutMs)
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout
    let response: Response
    try {
      response = await (config.fetch ?? globalThis.fetch)(url, {
        method,
        headers,
        body: init.body === undefined ? null : JSON.stringify(init.body),
        credentials: 'include',
        signal,
      })
    } catch (error) {
      if (init.signal?.aborted) throw error
      throw new ApiError({
        status: 0,
        code: 'NETWORK',
        message: timeout.aborted
          ? 'The server took too long to answer. Try again.'
          : "Can't reach the server. Check your connection and try again.",
      })
    }
    return readResponse(response)
  }
}

export function fillPath(
  path: string,
  values: Readonly<Record<string, string>> | undefined,
): string {
  return path.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values?.[name]
    return value === undefined ? whole : encodeURIComponent(value)
  })
}
