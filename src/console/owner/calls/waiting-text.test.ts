import { describe, expect, it } from 'vitest'
import { endingOf, placeInLine } from './waiting-text'

describe('placeInLine', () => {
  it.each([
    ['waiting', 1, 0, 'Next in line, any moment now.'],
    ['waiting', 1, 61, 'Next in line, about 2 min.'],
    ['waiting', 2, 240, '1 call goes first, about 4 min.'],
    ['waiting', 4, 480, '3 calls go first, about 8 min.'],
    ['starting', null, null, 'Starting now.'],
  ] as const)('%s, position %s, %s s', (status, position, expected_wait_seconds, text) => {
    expect(placeInLine({ status, position, expected_wait_seconds })).toBe(text)
  })
})

describe('endingOf', () => {
  it('explains only calls that left the queue without ringing', () => {
    expect(['waiting', 'starting', 'called'].map((s) => endingOf(s as 'waiting'))).toEqual([
      null,
      null,
      null,
    ])
    expect(endingOf('expired')?.title).toBe('The line stayed busy for too long')
  })
})
