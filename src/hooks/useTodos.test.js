import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTodos, todoReducer } from './useTodos'

describe('todoReducer', () => {
  const sample = [
    { id: 1, text: 'Buy milk', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
    { id: 2, text: 'Read book', done: true, tags: ['study'], dueDate: null, order: 1, createdAt: 1001 },
  ]

  it('ADD_TODO adds a new todo with correct shape', () => {
    const state = todoReducer([], {
      type: 'ADD_TODO',
      payload: { text: 'Hello', tags: ['work'], dueDate: '2026-06-20' },
    })
    expect(state).toHaveLength(1)
    expect(state[0].text).toBe('Hello')
    expect(state[0].tags).toEqual(['work'])
    expect(state[0].dueDate).toBe('2026-06-20')
    expect(state[0].done).toBe(false)
    expect(state[0].id).toBeTypeOf('number')
  })

  it('EDIT_TODO changes text', () => {
    const state = todoReducer(sample, { type: 'EDIT_TODO', payload: { id: 1, text: 'Updated' } })
    expect(state[0].text).toBe('Updated')
    expect(state[1].text).toBe('Read book')
  })

  it('EDIT_TODO rejects empty/whitespace text', () => {
    const state = todoReducer(sample, { type: 'EDIT_TODO', payload: { id: 1, text: '  ' } })
    expect(state[0].text).toBe('Buy milk')
  })

  it('TOGGLE_TODO flips done', () => {
    const state = todoReducer(sample, { type: 'TOGGLE_TODO', payload: { id: 1 } })
    expect(state[0].done).toBe(true)
  })

  it('DELETE_TODO removes todo', () => {
    const state = todoReducer(sample, { type: 'DELETE_TODO', payload: { id: 1 } })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(2)
  })

  it('CLEAR_DONE removes completed todos', () => {
    const state = todoReducer(sample, { type: 'CLEAR_DONE' })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(1)
  })

  it('REORDER moves todo from one index to another', () => {
    const three = [
      { id: 1, text: 'A', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
      { id: 2, text: 'B', done: false, tags: [], dueDate: null, order: 1, createdAt: 1001 },
      { id: 3, text: 'C', done: false, tags: [], dueDate: null, order: 2, createdAt: 1002 },
    ]
    const state = todoReducer(three, { type: 'REORDER', payload: { fromIndex: 0, toIndex: 2 } })
    expect(state[0].id).toBe(2)
    expect(state[1].id).toBe(3)
    expect(state[2].id).toBe(1)
    expect(state[0].order).toBe(0)
    expect(state[1].order).toBe(1)
    expect(state[2].order).toBe(2)
  })

  it('BATCH_TOGGLE sets done on multiple todos', () => {
    const state = todoReducer(sample, { type: 'BATCH_TOGGLE', payload: { ids: [1, 2], done: false } })
    expect(state[0].done).toBe(false)
    expect(state[1].done).toBe(false)
  })

  it('BATCH_DELETE removes multiple todos', () => {
    const state = todoReducer(sample, { type: 'BATCH_DELETE', payload: { ids: [1] } })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(2)
  })
})

describe('useTodos', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads initial state from localStorage', () => {
    const saved = [{ id: 1, text: 'Saved', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 }]
    localStorage.setItem('todos', JSON.stringify(saved))
    const { result } = renderHook(() => useTodos())
    expect(result.current.todos).toHaveLength(1)
    expect(result.current.todos[0].text).toBe('Saved')
  })

  it('falls back to empty array on corrupt localStorage', () => {
    localStorage.setItem('todos', 'not-json')
    const { result } = renderHook(() => useTodos())
    expect(result.current.todos).toEqual([])
  })

  it('persists todos to localStorage after dispatch', () => {
    const { result } = renderHook(() => useTodos())
    act(() => {
      result.current.dispatch({ type: 'ADD_TODO', payload: { text: 'Test', tags: [], dueDate: null } })
    })
    const stored = JSON.parse(localStorage.getItem('todos'))
    expect(stored).toHaveLength(1)
    expect(stored[0].text).toBe('Test')
  })
})
