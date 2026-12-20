import { describe, expect, it } from 'vitest'
import { callCost, formatWait, normalizeIndiaMobile, phoneEnding } from './call-format'

describe('normalizeIndiaMobile', () => {
  it.each([
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['919876543210', '+919876543210'],
    [' (98765) 43210 ', '+919876543210'],
    ['6000000000', '+916000000000'],
  ])('accepts %j', (raw, e164) => {
    expect(normalizeIndiaMobile(raw)).toBe(e164)
  })

  it.each(['', '12345', '5876543210', '+14155550123', '98765 4321', '987654321012', 'abcdefghij'])(
    'refuses %j',
    (raw) => {
      expect(normalizeIndiaMobile(raw)).toBeNull()
    },
  )
})

describe('call formatting', () => {
  it('shows only the end of a masked number', () => {
    expect(phoneEnding('*********3210')).toBe('ending 3210')
    expect(phoneEnding('****')).toBe('number hidden')
  })

  it('reads a wait in minutes and seconds', () => {
    expect(formatWait(45)).toBe('45 s')
    expect(formatWait(120)).toBe('2 min')
    expect(formatWait(125.2)).toBe('2 min 6 s')
    expect(formatWait(-3)).toBe('0 s')
  })
})

describe('clocks', () => {
  it('reads a running call like a stopwatch', async () => {
    const { formatClock } = await import('./call-format')
    expect(formatClock(7)).toBe('0:07')
    expect(formatClock(754)).toBe('12:34')
    expect(formatClock(3723)).toBe('1:02:03')
    expect(formatClock(-1)).toBe('0:00')
  })

  it('shows call times in India time', async () => {
    const { formatCallTime } = await import('./call-format')
    expect(formatCallTime('2026-12-13T05:01:00Z')).toBe('13 Dec, 10:31 am')
    expect(formatCallTime('not a date')).toBe('not a date')
  })
})

describe('what a call cost', () => {
  it('is the charge once written, and says why there is none', () => {
    const ended = { status: 'ended' as const, duration_seconds: 125, charge_paise: 3000 }
    expect(callCost(ended)).toBe('₹30')
    expect(callCost({ ...ended, charge_paise: null })).toBe('Being worked out')
    expect(callCost({ ...ended, duration_seconds: null, charge_paise: null })).toBe('Not charged')
    expect(callCost({ ...ended, status: 'talking' as const, charge_paise: null })).toBeNull()
  })
})
