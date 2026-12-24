import { describe, expect, it } from 'vitest'
import {
  headingOffset,
  sectionsNotFound,
  siteName,
  stepStates,
  urlProblem,
  withScheme,
} from './import-utils.ts'

const HEADINGS = ['ABOUT THE BUSINESS', 'PRODUCTS AND PRICES', 'OFFERS', 'HOURS']

describe('stepStates', () => {
  it('marks the steps before the current one done', () => {
    expect(stepStates({ status: 'extracting', extracted_chars: 0 })).toEqual([
      'done',
      'current',
      'waiting',
    ])
  })

  it('has nothing current while queued and everything done once succeeded', () => {
    expect(stepStates({ status: 'queued', extracted_chars: 0 })).toEqual([
      'waiting',
      'waiting',
      'waiting',
    ])
    expect(stepStates({ status: 'succeeded', extracted_chars: 900 })).toEqual([
      'done',
      'done',
      'done',
    ])
  })

  it('shows how far a failed import got', () => {
    expect(stepStates({ status: 'failed', extracted_chars: 0 })).toEqual([
      'waiting',
      'waiting',
      'waiting',
    ])
    expect(stepStates({ status: 'failed', extracted_chars: 1200 })).toEqual([
      'done',
      'done',
      'waiting',
    ])
  })
})

describe('sectionsNotFound', () => {
  it('names each heading whose section says NOT FOUND ON WEBSITE, once', () => {
    const text = [
      'ABOUT THE BUSINESS',
      'A shop.',
      'OFFERS',
      'NOT FOUND ON WEBSITE',
      'Not found on website either',
      'HOURS',
      '- Not found on website',
    ].join('\n')
    expect(sectionsNotFound(text, HEADINGS)).toEqual(['OFFERS', 'HOURS'])
  })

  it('ignores the words before any heading and finds nothing in a full brief', () => {
    expect(sectionsNotFound('NOT FOUND ON WEBSITE\nOFFERS\n10% off', HEADINGS)).toEqual([])
  })
})

describe('headingOffset', () => {
  it('finds where the heading line starts', () => {
    const text = 'ABOUT THE BUSINESS\nA shop.\nOFFERS\nNone'
    expect(text.slice(headingOffset(text, 'OFFERS'))).toBe('OFFERS\nNone')
    expect(headingOffset(text, 'HOURS')).toBe(-1)
  })
})

describe('siteName', () => {
  it('shows the host of a URL and leaves other text alone', () => {
    expect(siteName('https://knetra.live/about')).toBe('knetra.live')
    expect(siteName('not a url')).toBe('not a url')
  })
})

describe('urlProblem and withScheme', () => {
  it('accepts a bare host or an https address, and adds the scheme', () => {
    expect(urlProblem('shop.example.com')).toBeUndefined()
    expect(urlProblem(' https://shop.example.com/about ')).toBeUndefined()
    expect(withScheme(' shop.example.com ')).toBe('https://shop.example.com')
    expect(withScheme('https://shop.example.com')).toBe('https://shop.example.com')
  })

  it('names what is wrong: empty, not https, not an address', () => {
    expect(urlProblem('  ')).toBe('Enter the business’s website address.')
    expect(urlProblem('http://shop.example.com')).toBe('Use the https:// address of the website.')
    expect(urlProblem('https://')).toMatch(/not a website address/)
  })
})
