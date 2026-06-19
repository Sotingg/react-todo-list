import { useReducer, useEffect } from 'react'

const STORAGE_KEY = 'todos'

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function todoReducer(state, action) {
  switch (action.type) {
    case 'ADD_TODO': {
      const { text, tags, dueDate } = action.payload
      const maxOrder = state.reduce((max, t) => Math.max(max, t.order), -1)
      const now = Date.now()
      return [...state, {
        id: now,
        text,
        done: false,
        tags: tags || [],
        dueDate: dueDate || null,
        order: maxOrder + 1,
        createdAt: now,
      }]
    }

    case 'EDIT_TODO': {
      const { id, text } = action.payload
      if (!text.trim()) return state
      return state.map(t => t.id === id ? { ...t, text: text.trim() } : t)
    }

    case 'TOGGLE_TODO':
      return state.map(t => t.id === action.payload.id ? { ...t, done: !t.done } : t)

    case 'DELETE_TODO':
      return state.filter(t => t.id !== action.payload.id)

    case 'CLEAR_DONE':
      return state.filter(t => !t.done)

    case 'REORDER': {
      const { fromIndex, toIndex } = action.payload
      const reordered = [...state]
      const [moved] = reordered.splice(fromIndex, 1)
      reordered.splice(toIndex, 0, moved)
      return reordered.map((t, i) => ({ ...t, order: i }))
    }

    case 'BATCH_TOGGLE': {
      const { ids, done } = action.payload
      const idSet = new Set(ids)
      return state.map(t => idSet.has(t.id) ? { ...t, done } : t)
    }

    case 'BATCH_DELETE': {
      const idSet = new Set(action.payload.ids)
      return state.filter(t => !idSet.has(t.id))
    }

    default:
      return state
  }
}

export function useTodos() {
  const [todos, dispatch] = useReducer(todoReducer, null, loadTodos)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch { /* degrade gracefully */ }
  }, [todos])

  return { todos, dispatch }
}
