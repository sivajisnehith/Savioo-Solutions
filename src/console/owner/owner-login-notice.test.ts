import { describe, expect, it } from 'vitest'
import { ownerLoginNotice } from './owner-login-notice.ts'

describe('owner login notice selection', () => {
  it.each(['__proto__', 'constructor', 'toString', 'unknown'])(
    'rejects unapproved reason %s',
    (reason) => {
      expect(ownerLoginNotice(reason, null)).toBeNull()
      expect(ownerLoginNotice(null, reason)).toEqual(ownerLoginNotice(null, 'failed'))
    },
  )
  it('keeps a Google failure ahead of a session notice', () => {
    expect(ownerLoginNotice('expired', 'cancelled')).toMatchObject({
      title: 'Google sign-in was cancelled. Try again, or use your password.',
    })
  })
})
