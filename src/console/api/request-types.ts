import type { paths } from './schema.d.ts'

export const API_BASE = '/api/v1'
export const REQUEST_TIMEOUT_MS = 15_000
export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'
type StripBase<P> = P extends `${typeof API_BASE}${infer Rest}` ? Rest : never
type ApiPath = StripBase<keyof paths>
export type Operation<P extends ApiPath, M extends Method> = NonNullable<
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
export type JsonBody<O> = O extends { requestBody: { content: { 'application/json': infer B } } }
  ? B
  : undefined
type QueryOf<O> = O extends { parameters: { query?: infer Q } } ? NonNullable<Q> : never
type PathOf<O> = O extends { parameters: { path: infer X } }
  ? X extends Record<string, string>
    ? X
    : never
  : never

export type QueryValue = string | number | boolean | null | undefined
export type Options = { readonly signal?: AbortSignal | undefined }
/** Fills the path's {placeholders}; each value is URL-encoded. */
export type PathOption<O> = [PathOf<O>] extends [never] ? { path?: undefined } : { path: PathOf<O> }
export type ChangeOptions = Options & {
  readonly path?: Readonly<Record<string, string>> | undefined
  /** E.g. Idempotency-Key on creates, If-Match on edits (see ifMatch). */
  readonly headers?: Readonly<Record<string, string>> | undefined
  /** For uploads: a photo needs longer than REQUEST_TIMEOUT_MS on a slow phone line. */
  readonly timeoutMs?: number | undefined
}

export type ClientConfig = {
  readonly fetch?: typeof fetch
  readonly timeoutMs?: number
}
export type RequestOptions = Options & {
  readonly query?: Readonly<Record<string, QueryValue>> | undefined
  readonly body?: unknown
  readonly headers?: Readonly<Record<string, string>> | undefined
  readonly timeoutMs?: number | undefined
}
export type Result<P extends ApiPath, M extends Method> = Promise<SuccessJson<Operation<P, M>>>
export type GetArgs<P extends PathFor<'get'>> = [PathOf<Operation<P, 'get'>>] extends [never]
  ? [options?: Options & { query?: QueryOf<Operation<P, 'get'>> }]
  : [options: Options & { query?: QueryOf<Operation<P, 'get'>>; path: PathOf<Operation<P, 'get'>> }]
export type PostArgs<P extends PathFor<'post'>> =
  JsonBody<Operation<P, 'post'>> extends undefined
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
