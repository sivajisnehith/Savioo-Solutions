import { describe, expect, it } from 'vitest'
import { loginNotice } from './login-notice.ts'

describe('login reason messages', () => {
  it.each([null, '', 'unknown', '__proto__', 'constructor', 'toString'])(
    'ignores an unapproved reason: %s',
    (reason) => {
      expect(loginNotice(reason)).toBeNull()
    },
  )
  it.each(['expired', 'logged-out', 'setup-done', 'password-reset'])(
    'recognises the approved reason: %s',
    (reason) => {
      expect(loginNotice(reason)?.title).toEqual(expect.any(String))
    },
  )
})
