import { describe, expect, it } from 'vitest'
import { wavBytes } from './files'
import { plainLine, sectionName, teachingName } from './teach-text'

describe('wavBytes', () => {
  it('writes one-channel 16 kHz 16-bit sound, cutting what is too loud', () => {
    const view = new DataView(wavBytes(new Float32Array([0, 1, -2])))
    const text = (at: number) => String.fromCharCode(...new Uint8Array(view.buffer, at, 4))
    expect([text(0), text(8), text(36)]).toEqual(['RIFF', 'WAVE', 'data'])
    expect([view.getUint16(22, true), view.getUint32(24, true), view.getUint16(34, true)]).toEqual([
      1, 16_000, 16,
    ])
    expect([view.byteLength, view.getUint32(4, true), view.getUint32(40, true)]).toEqual([
      50, 42, 6,
    ])
    expect([44, 46, 48].map((at) => view.getInt16(at, true))).toEqual([0, 32_767, -32_767])
  })
})

it('names sections, lessons and lines for the owner', () => {
  expect(sectionName('PRODUCTS AND SERVICES (with prices as they should be spoken)')).toBe(
    'Products and prices',
  )
  expect(sectionName('TIMELINE')).toBe('TIMELINE')
  expect(sectionName('')).toBe('Other')
  expect(teachingName({ source: 'photo', label: null })).toBe('Your photo')
  expect(teachingName({ source: 'text', label: 'Fee is ₹8,000' })).toBe('Your text: Fee is ₹8,000')
  expect([plainLine('- Tea'), plainLine('Q: Tea?')]).toEqual(['Tea', 'Q: Tea?'])
})
