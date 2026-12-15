import { describe, expect, it } from 'vitest'
import { safeNextPath } from './safeNext'

describe('safeNextPath', () => {
  it.each([
    ['/audit', '/audit'],
    ['/audit?action=auth.login#top', '/audit?action=auth.login#top'],
    ['/a/../audit', '/audit'],
  ])('keeps a path inside the app: %s', (next, expected) => {
    expect(safeNextPath(next)).toBe(expected)
  })

  it.each([
    null,
    '',
    'audit',
    '//evil.example/x',
    String.raw`/\evil.example`, // browsers read /\ like //
    'https://evil.example/',
    'javascript:alert(1)',
    '/login',
    '/setup',
  ])('refuses %s and goes home', (next) => {
    expect(safeNextPath(next)).toBe('/')
  })
})
