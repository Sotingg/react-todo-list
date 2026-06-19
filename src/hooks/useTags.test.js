import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTags } from './useTags'

describe('useTags', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('includes preset tags in allTags', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.allTags).toEqual(
      expect.arrayContaining(['work', 'personal', 'study', 'health', 'shopping'])
    )
  })

  it('starts with empty custom tags', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.customTags).toEqual([])
  })

  it('addCustomTag adds a new tag', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    expect(result.current.customTags).toContain('urgent')
    expect(result.current.allTags).toContain('urgent')
  })

  it('addCustomTag returns false for duplicate (case-insensitive)', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    const ok = result.current.addCustomTag('URGENT')
    expect(ok).toBe(false)
    const count = result.current.customTags.filter(t => t === 'urgent').length
    expect(count).toBe(1)
  })

  it('addCustomTag returns false for preset tag', () => {
    const { result } = renderHook(() => useTags())
    const ok = result.current.addCustomTag('work')
    expect(ok).toBe(false)
  })

  it('addCustomTag trims and rejects empty/whitespace', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.addCustomTag('')).toBe(false)
    expect(result.current.addCustomTag('   ')).toBe(false)
  })

  it('removeCustomTag removes only custom tags', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    act(() => result.current.removeCustomTag('urgent'))
    expect(result.current.customTags).not.toContain('urgent')
    expect(result.current.allTags).toContain('work')
  })

  it('persists custom tags to localStorage', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    const { result: r2 } = renderHook(() => useTags())
    expect(r2.current.customTags).toContain('urgent')
  })
})
