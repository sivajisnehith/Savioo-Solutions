import { describe, expect, it } from 'vitest'
import { groupKey, maskEmail, normaliseCode, readSetupToken } from './auth-format'

describe('auth helpers', () => {
  it('normalises pasted codes', () => {
    expect(normaliseCode('totp', ' 123 456 ')).toBe('123456')
    expect(normaliseCode('recovery', ' ABCDE-fghjk ')).toBe('abcde-fghjk')
  })

  it('masks the email but keeps the domain', () => {
    expect(maskEmail('asha@example.com')).toBe('a••••@example.com')
    expect(maskEmail('not-an-email')).toBe('not-an-email')
  })

  it('reads the setup token from the fragment only when sane', () => {
    expect(readSetupToken('#token=abc')).toBe('abc')
    expect(readSetupToken('')).toBeNull()
    expect(readSetupToken('#other=1')).toBeNull()
    expect(readSetupToken(`#token=${'x'.repeat(129)}`)).toBeNull()
  })

  it('groups the key in fours for typing', () => {
    expect(groupKey('JBSWY3DPEHPK3PXP')).toBe('JBSW Y3DP EHPK 3PXP')
    expect(groupKey('ABCDEF')).toBe('ABCD EF')
  })
})
