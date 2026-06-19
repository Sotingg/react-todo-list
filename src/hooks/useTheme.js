import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'theme'
const MODES = ['light', 'dark', 'system']

function loadTheme() {
  try { return localStorage.getItem(STORAGE_KEY) }
  catch { return null }
}
function saveTheme(value) {
  try { localStorage.setItem(STORAGE_KEY, value) }
  catch { /* degrade gracefully */ }
}

function getSystemPreference() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTheme(mode) {
  return mode === 'system' ? getSystemPreference() : mode
}

function applyTheme(resolved) {
  document.documentElement.setAttribute('data-theme', resolved)
}

export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    const stored = loadTheme()
    return stored && MODES.includes(stored) ? stored : 'system'
  })

  const resolvedTheme = resolveTheme(theme)

  useEffect(() => {
    applyTheme(resolvedTheme)
  }, [resolvedTheme])

  // Listen for system preference changes when in 'system' mode
  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme(getSystemPreference())
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  const setTheme = useCallback((mode) => {
    setThemeState(mode)
    saveTheme(mode)
  }, [])

  const cycleTheme = useCallback(() => {
    setThemeState(prev => {
      const idx = MODES.indexOf(prev)
      const next = MODES[(idx + 1) % MODES.length]
      saveTheme(next)
      return next
    })
  }, [])

  return { theme, resolvedTheme, setTheme, cycleTheme }
}
