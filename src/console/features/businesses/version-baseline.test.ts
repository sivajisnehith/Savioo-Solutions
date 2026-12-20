import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useBaseline } from './form-utils.ts'
import { requireVersion } from './version-utils.ts'

describe('version selection and draft baseline', () => {
  it('rejects missing selections before a request can be sent', () => {
    expect(() => requireVersion(undefined)).toThrow('Select a saved version')
    const version = { id: 'draft', updated_at: '2026-12-15T00:00:00Z' }
    expect(requireVersion(version)).toBe(version)
  })

  it('adopts the first saved version, protects dirty edits and remembers a successful save', () => {
    type Version = { id: string; updated_at: string }
    const adopt = vi.fn<(value: Version) => void>()
    const initialProps: { latest: Version | undefined; dirty: boolean } = {
      latest: undefined,
      dirty: false,
    }
    const { result, rerender } = renderHook(
      ({ latest, dirty }: { latest: Version | undefined; dirty: boolean }) =>
        useBaseline(latest, dirty, adopt),
      { initialProps },
    )
    expect(result.current.baseRef.current).toBeUndefined()
    const first = { id: 'draft', updated_at: '2026-12-15T00:00:00Z' }
    rerender({ latest: first, dirty: false })
    expect(adopt).toHaveBeenCalledWith(first)
    const newer = { ...first, updated_at: '2026-12-16T00:00:00Z' }
    rerender({ latest: newer, dirty: true })
    expect(result.current.baseRef.current).toBe(first)
    expect(adopt).toHaveBeenCalledTimes(1)
    act(() => result.current.remember(newer))
    expect(result.current.baseRef.current).toBe(newer)
  })
})
