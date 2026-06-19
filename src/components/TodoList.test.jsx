import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TodoList } from './TodoList'

const sampleTodos = [
  { id: 1, text: 'Task A', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
  { id: 2, text: 'Task B', done: false, tags: [], dueDate: null, order: 1, createdAt: 1001 },
]

describe('TodoList', () => {
  it('renders all todos', () => {
    render(<TodoList todos={sampleTodos} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={true} />)
    expect(screen.getByText('Task A')).toBeInTheDocument()
    expect(screen.getByText('Task B')).toBeInTheDocument()
  })

  it('shows empty message when no todos', () => {
    render(<TodoList todos={[]} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={true} />)
    expect(screen.getByText(/nothing/i)).toBeInTheDocument()
  })

  it('disables drag when reorderEnabled is false', () => {
    render(<TodoList todos={sampleTodos} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={false} />)
    const handles = screen.getAllByText('⠿')
    handles.forEach(h => expect(h).not.toHaveAttribute('draggable'))
  })
})
