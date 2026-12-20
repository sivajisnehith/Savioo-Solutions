import { describe, expect, it } from 'vitest'
import { ApiError, errorMessage, isTransient } from './errors'

const err = (init: Partial<ConstructorParameters<typeof ApiError>[0]>) =>
  new ApiError({ status: 400, code: 'INTERNAL', message: 'Server message.', ...init })

describe('errorMessage', () => {
  it('shows the server message, which the backend writes to be safe for people', () => {
    expect(errorMessage(err({ code: 'OTP_INVALID', message: 'That code is not right.' }))).toBe(
      'That code is not right.',
    )
  })

  it('says how long to wait when rate limited', () => {
    expect(errorMessage(err({ code: 'RATE_LIMITED', retryAfterSeconds: 30 }))).toBe(
      'Too many attempts. Try again in 30 seconds.',
    )
    expect(errorMessage(err({ code: 'RATE_LIMITED' }))).toBe(
      'Too many attempts. Wait a minute and try again.',
    )
  })

  it('never shows the text of an unexpected exception', () => {
    expect(errorMessage(new TypeError('x is undefined at line 4'))).toBe(
      'Something went wrong. Quote the reference if you contact support.',
    )
  })
})

describe('isTransient', () => {
  it('retries network trouble and server errors, never client errors', () => {
    expect(isTransient(err({ status: 0, code: 'NETWORK' }))).toBe(true)
    expect(isTransient(err({ status: 503 }))).toBe(true)
    expect(isTransient(err({ status: 404, code: 'NOT_FOUND' }))).toBe(false)
    expect(isTransient(err({ status: 429, code: 'RATE_LIMITED' }))).toBe(false)
    expect(isTransient(new Error('boom'))).toBe(false)
  })
})
