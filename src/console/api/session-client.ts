import { isApiError } from './errors.ts'
import type { ChangeOptions, ClientConfig } from './request-types.ts'
import { createTransport, fillPath } from './transport.ts'
import type { Me } from './types.ts'

/** Each client owns its in-memory CSRF token; authentication cookies stay HttpOnly. */
export function createSessionClient(config: ClientConfig) {
  let csrfToken: string | null = null
  const send = createTransport(config, () => csrfToken)

  async function refreshSession(signal?: AbortSignal): Promise<Me> {
    const me = (await send('GET', '/me', { signal })) as Me
    csrfToken = me.csrf_token
    return me
  }

  async function change(
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body: unknown,
    options: ChangeOptions,
  ): Promise<unknown> {
    const { signal, headers, timeoutMs } = options
    const init = { body, signal, headers, timeoutMs }
    const target = fillPath(path, options.path)
    try {
      return await send(method, target, init)
    } catch (error) {
      if (!isApiError(error, 'CSRF_FAILED')) throw error
      await refreshSession(options.signal)
      return send(method, target, init) // Retry once, preserving body and headers.
    }
  }

  function setSession(me: Pick<Me, 'csrf_token'> | null): void {
    csrfToken = me?.csrf_token ?? null
  }

  return { send, change, refreshSession, setSession }
}
