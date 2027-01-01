import { describe, expect, it } from 'vitest'
import { formatCost } from './model-price.ts'

describe('model prices', () => {
  it('shows tiny costs with two significant digits and larger ones in cents', () => {
    expect(formatCost('0.00003225')).toBe('$0.000032')
    expect(formatCost('0.00000008')).toBe('$0.00000008')
    expect(formatCost('0.125')).toBe('$0.13')
    expect(formatCost('0')).toBe('$0.00')
  })
})
