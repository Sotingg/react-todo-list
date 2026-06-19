import { useState, useCallback } from 'react'

const STORAGE_KEY = 'customTags'
const PRESET_TAGS = ['work', 'personal', 'study', 'health', 'shopping']

function loadCustomTags() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCustomTags(tags) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tags))
  } catch { /* degrade gracefully */ }
}

export function useTags() {
  const [customTags, setCustomTags] = useState(loadCustomTags)

  const allTags = [...PRESET_TAGS, ...customTags]

  const addCustomTag = useCallback((tag) => {
    const trimmed = tag.trim()
    if (!trimmed) return false
    const lower = trimmed.toLowerCase()
    const exists = allTags.some(t => t.toLowerCase() === lower)
    if (exists) return false
    setCustomTags(prev => {
      const next = [...prev, trimmed]
      saveCustomTags(next)
      return next
    })
    return true
  }, [allTags])

  const removeCustomTag = useCallback((tag) => {
    setCustomTags(prev => {
      const next = prev.filter(t => t !== tag)
      saveCustomTags(next)
      return next
    })
  }, [])

  return { allTags, customTags, addCustomTag, removeCustomTag }
}
