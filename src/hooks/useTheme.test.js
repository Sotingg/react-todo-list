import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTheme } from './useTheme'

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to system mode when no stored preference', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('system')
  })

  it('reads stored theme from localStorage', () => {
    localStorage.setItem('theme', 'dark')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('cycleTheme cycles light → dark → system → light', () => {
    localStorage.setItem('theme', 'light')
    const { result } = renderHook(() => useTheme())

    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('dark')

    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('system')

    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('light')
  })

  it('setTheme sets specific mode', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('dark'))
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('sets data-theme attribute on html element', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('dark'))
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('resolvedTheme returns actual light/dark value', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('dark'))
    expect(result.current.resolvedTheme).toBe('dark')

    act(() => result.current.setTheme('light'))
    expect(result.current.resolvedTheme).toBe('light')
  })

  it('resolvedTheme in system mode uses matchMedia', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: true, // prefers dark
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    localStorage.setItem('theme', 'system')
    const { result } = renderHook(() => useTheme())

    expect(result.current.theme).toBe('system')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('persists theme choice to localStorage', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('dark'))
    expect(localStorage.getItem('theme')).toBe('dark')

    act(() => result.current.setTheme('system'))
    expect(localStorage.getItem('theme')).toBe('system')
  })

  it('does not crash when localStorage.getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('localStorage unavailable')
    })

    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('system')
  })

  it('does not crash when localStorage.setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('localStorage unavailable')
    })

    const { result } = renderHook(() => useTheme())

    act(() => result.current.setTheme('dark'))
    expect(result.current.theme).toBe('dark')

    act(() => result.current.cycleTheme())
    // dark -> system (index 1 -> (1+1)%3 = 2)
    expect(result.current.theme).toBe('system')

    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('light')
  })
})
