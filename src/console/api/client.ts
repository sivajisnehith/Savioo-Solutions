// Public API: contract-typed requests with per-client session state.
import type {
  ChangeOptions,
  ClientConfig,
  GetArgs,
  JsonBody,
  Operation,
  Options,
  PathFor,
  PathOption,
  PostArgs,
  QueryValue,
  Result,
} from './request-types.ts'
import { createSessionClient } from './session-client.ts'
import { fillPath } from './transport.ts'

export { API_BASE, REQUEST_TIMEOUT_MS } from './request-types.ts'
export type { PathFor } from './request-types.ts'
export type ApiClient = ReturnType<typeof createApiClient>

// Response assertions preserve the generated OpenAPI contract at this boundary.
// They do not provide runtime validation of successful response bodies.
export function createApiClient(config: ClientConfig = {}) {
  const { send, change, refreshSession, setSession } = createSessionClient(config)
  return {
    get<P extends PathFor<'get'>>(path: P, ...[options]: GetArgs<P>): Result<P, 'get'> {
      const o = (options ?? {}) as Options & { query?: unknown; path?: Record<string, string> }
      return send('GET', fillPath(path, o.path), {
        query: o.query as Record<string, QueryValue> | undefined,
        signal: o.signal,
      }) as Result<P, 'get'>
    },
    post<P extends PathFor<'post'>>(
      path: P,
      ...[body, options = {}]: PostArgs<P>
    ): Result<P, 'post'> {
      return change('POST', path, body, options) as Result<P, 'post'>
    },
    patch<P extends PathFor<'patch'>>(
      path: P,
      body: JsonBody<Operation<P, 'patch'>>,
      options: ChangeOptions & PathOption<Operation<P, 'patch'>>,
    ): Result<P, 'patch'> {
      return change('PATCH', path, body, options) as Result<P, 'patch'>
    },
    put<P extends PathFor<'put'>>(
      path: P,
      body: JsonBody<Operation<P, 'put'>>,
      options: ChangeOptions & PathOption<Operation<P, 'put'>>,
    ): Result<P, 'put'> {
      return change('PUT', path, body, options) as Result<P, 'put'>
    },
    delete<P extends PathFor<'delete'>>(
      path: P,
      options: ChangeOptions & PathOption<Operation<P, 'delete'>>,
    ): Result<P, 'delete'> {
      return change('DELETE', path, undefined, options) as Result<P, 'delete'>
    },
    me: refreshSession,
    setSession,
  }
}

export const api = createApiClient()

/** Reject an edit if the resource has changed since the person loaded it. */
export function ifMatch(resource: { readonly updated_at: string }): Record<string, string> {
  return { 'If-Match': `"${resource.updated_at}"` }
}

/** Reuse one key per create form so a retry cannot create a second resource. */
export function idempotent(key: string): Record<string, string> {
  return { 'Idempotency-Key': key }
}
