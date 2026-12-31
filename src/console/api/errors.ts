// Every failed API call becomes an ApiError, so screens handle one shape.
// The backend's error envelope (design §4.4, §7.3):
//   {"error": {"code": "...", "message": "...", "details": {...}, "request_id": "..."}}
// The envelope is produced by exception handlers, so it is not in the OpenAPI file; this
// mirrors backend/src/vaani/platform/errors.py.

/** Codes the backend sends, plus two the client produces itself. */
export const KNOWN_CODES = [
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'FORBIDDEN',
  'CSRF_FAILED',
  'NOT_FOUND',
  'METHOD_NOT_ALLOWED',
  'INVALID_STATE',
  'STALE_WRITE',
  'PRECONDITION_REQUIRED',
  'KNOWLEDGE_TOO_LARGE',
  'NOT_READY',
  'VALIDATION_FAILED',
  'RATE_LIMITED',
  'EMAIL_UNAVAILABLE',
  // Starting an owner call (POST /calls): one code per refusal (Phase 3 plan E8).
  'IDEMPOTENCY_KEY_REUSED',
  'BUSINESS_NOT_ACTIVE',
  'CALLING_OFF',
  'OUTSIDE_WINDOW',
  'DAILY_CAP_REACHED',
  'SPEND_CAP_REACHED',
  'INSUFFICIENT_CREDITS',
  'PAYMENTS_UNAVAILABLE',
  'PAYMENT_FAILED',
  'NUMBER_OPTED_OUT',
  'PRICE_BELOW_COST',
  'LINE_BUSY',
  'CALL_ALREADY_ACTIVE',
  'CALL_ALREADY_WAITING',
  'TOO_MANY_WAITING',
  'CAMPAIGNS_OFF',
  'CALL_FAILED',
  // Website import and "Test the agent" (Phase 5).
  'URL_NOT_ALLOWED',
  'IMPORT_RUNNING',
  'IMPORTS_BUSY',
  'IMPORT_UNAVAILABLE',
  'PREVIEW_UNAVAILABLE',
  'INTERNAL',
  // Client-side: the server could not be reached, or did not answer in time.
  'NETWORK',
  // Client-side: the server answered with something that is not the contract.
  'BAD_RESPONSE',
] as const

export type KnownErrorCode = (typeof KNOWN_CODES)[number]
/** A newer backend may send codes this build does not know; keep them, don't crash. */
export type ErrorCode = KnownErrorCode | (string & {})

type ApiErrorInit = {
  status: number
  code: ErrorCode
  message: string
  requestId?: string | null
  fieldErrors?: Record<string, string>
  retryAfterSeconds?: number | null
  details?: Record<string, unknown>
}

export class ApiError extends Error {
  override readonly name = 'ApiError'
  /** HTTP status; 0 when no response arrived. */
  readonly status: number
  readonly code: ErrorCode
  /** Quote this to support; null when no request reached the server. */
  readonly requestId: string | null
  /** VALIDATION_FAILED: field name → message. */
  readonly fieldErrors: Record<string, string>
  /** RATE_LIMITED: how long to wait. */
  readonly retryAfterSeconds: number | null
  /** The envelope's details as sent (e.g. on_file, checks); read them defensively. */
  readonly details: Record<string, unknown>

  constructor(init: ApiErrorInit) {
    // `message` is written by the backend to be safe to show a user.
    super(init.message)
    this.status = init.status
    this.code = init.code
    this.requestId = init.requestId ?? null
    this.fieldErrors = init.fieldErrors ?? {}
    this.retryAfterSeconds = init.retryAfterSeconds ?? null
    this.details = init.details ?? {}
  }
}

export function isApiError(error: unknown, code?: ErrorCode): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code)
}

const FALLBACK_BY_STATUS: Record<number, [KnownErrorCode, string]> = {
  401: ['UNAUTHENTICATED', 'Please log in.'],
  403: ['FORBIDDEN', 'You are not allowed to do this.'],
  404: ['NOT_FOUND', 'Not found.'],
  429: ['RATE_LIMITED', 'Too many requests. Please wait and try again.'],
}
const GENERIC_MESSAGE = 'Something went wrong. Quote the reference if you contact support.'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  )
}

function positiveInt(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : null
}

/** Builds an ApiError from a non-2xx response. Never throws; tolerates any body. */
export async function errorFromResponse(response: Response): Promise<ApiError> {
  const headerRequestId = response.headers.get('X-Request-ID')
  const headerRetryAfter = positiveInt(response.headers.get('Retry-After'))
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // Not JSON (a proxy error page, an empty body): fall through to the status mapping.
  }

  const envelope = isRecord(body) ? body.error : undefined
  if (
    isRecord(envelope) &&
    typeof envelope.code === 'string' &&
    typeof envelope.message === 'string'
  ) {
    const details = isRecord(envelope.details) ? envelope.details : {}
    return new ApiError({
      status: response.status,
      code: envelope.code,
      message: envelope.message,
      requestId: typeof envelope.request_id === 'string' ? envelope.request_id : headerRequestId,
      fieldErrors: stringRecord(details.fields),
      retryAfterSeconds: positiveInt(details.retry_after_seconds) ?? headerRetryAfter,
      details,
    })
  }

  const [code, message] = FALLBACK_BY_STATUS[response.status] ?? ['INTERNAL', GENERIC_MESSAGE]
  return new ApiError({
    status: response.status,
    code,
    message,
    requestId: headerRequestId,
    retryAfterSeconds: headerRetryAfter,
  })
}

/** The sentence to show a person for any error, API or not. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return GENERIC_MESSAGE
  if (error.code === 'RATE_LIMITED') {
    return error.retryAfterSeconds
      ? `Too many attempts. Try again in ${error.retryAfterSeconds} seconds.`
      : 'Too many attempts. Wait a minute and try again.'
  }
  return error.message || GENERIC_MESSAGE
}

/** Worth retrying automatically: the request may succeed unchanged (never 4xx). */
export function isTransient(error: unknown): boolean {
  return error instanceof ApiError && (error.code === 'NETWORK' || error.status >= 500)
}
