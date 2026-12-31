import { describe, expect, it } from 'vitest'
import {
  currentMonth,
  describeRate,
  formatMonth,
  formatRupees,
  formatSignedRupees,
  isMonth,
  minimumBalancePaise,
  minutesAffordable,
  monthOrCurrent,
  parseRupees,
  shiftMonth,
} from './billing'

const standard = {
  id: 'p1',
  name: 'Standard',
  currency: 'INR',
  rate_paise_per_minute: 1000,
  pulse_seconds: 60,
  is_active: true,
}
const tenSeconds = { ...standard, pulse_seconds: 10 } // what the Standard plan is now
const perSecond = { ...standard, pulse_seconds: 1 }

describe('months', () => {
  it('is the month in India, not in UTC', () => {
    // 20:00 UTC on 31 December is already 1 January in India.
    expect(currentMonth(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01')
    expect(currentMonth(new Date('2026-12-31T18:00:00Z'))).toBe('2026-12')
  })

  it('steps across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
    expect(shiftMonth('2026-05', -17)).toBe('2024-12')
  })

  it('reads and names months', () => {
    expect(isMonth('2026-12')).toBe(true)
    expect(isMonth('2026-13')).toBe(false)
    expect(isMonth('2026-1')).toBe(false)
    expect(isMonth(null)).toBe(false)
    expect(formatMonth('2026-12')).toBe('December 2026')
    const now = new Date('2026-12-14T06:00:00Z')
    expect(monthOrCurrent('2026-11', now)).toBe('2026-11')
    expect(monthOrCurrent('2027-01', now)).toBe('2026-12') // not started yet
    expect(monthOrCurrent('junk', now)).toBe('2026-12')
    expect(monthOrCurrent(null, now)).toBe('2026-12')
  })
})

describe('money', () => {
  it('shows rupees without needless paise, and the sign of a change', () => {
    expect(formatRupees(1000)).toBe('₹10')
    expect(formatRupees(125_050)).toBe('₹1,250.50')
    expect(formatSignedRupees(50_000)).toBe('+₹500')
    expect(formatSignedRupees(-3000)).toBe('-₹30')
  })

  it('describes plans', () => {
    expect(describeRate(standard)).toBe('₹10 per started minute')
    expect(describeRate(perSecond)).toBe('₹10 per minute, charged per second')
    expect(describeRate(tenSeconds)).toBe('₹10 per minute, rounded up to the next 10 seconds')
  })

  it('works out minutes and the smallest balance as the server does', () => {
    expect(minutesAffordable(2500, standard)).toBe(2)
    expect(minutesAffordable(-500, standard)).toBe(0)
    expect(minutesAffordable(1000, perSecond)).toBe(1)
    expect(minutesAffordable(1000, { ...standard, rate_paise_per_minute: 0 })).toBeNull()
    expect(minutesAffordable(2500, tenSeconds)).toBe(2)
    expect(minimumBalancePaise(standard)).toBe(1000)
    expect(minimumBalancePaise(tenSeconds)).toBe(834)
    expect(minimumBalancePaise(perSecond)).toBe(750)
  })

  it('reads whole rupees', () => {
    const limits = { min: 100, max: 50_000 }
    expect(parseRupees('1,000', limits)).toEqual({ paise: 100_000 })
    expect(parseRupees(' ₹500 ', limits)).toEqual({ paise: 50_000 })
    expect(parseRupees('', limits)).toEqual({ error: 'Enter an amount.' })
    expect(parseRupees('99.50', limits)).toEqual({ error: 'Enter whole rupees, without paise.' })
    expect(parseRupees('99', limits)).toEqual({
      error: 'Enter an amount from ₹100 to ₹50,000.',
    })
    expect(parseRupees('50001', limits)).toEqual({
      error: 'Enter an amount from ₹100 to ₹50,000.',
    })
  })
})
