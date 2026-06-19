import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoItem } from './TodoItem'

const baseTodo = {
  id: 1, text: 'Buy groceries', done: false, tags: ['work'],
  dueDate: null, order: 0, createdAt: 1000,
}

describe('TodoItem', () => {
  it('renders todo text', () => {
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
  })

  it('renders tags', () => {
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText('work')).toBeInTheDocument()
  })

  it('has done class when todo is done', () => {
    const doneTodo = { ...baseTodo, done: true }
    render(<TodoItem todo={doneTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    const item = screen.getByText('Buy groceries').closest('.todo-item')
    expect(item).toHaveClass('done')
  })

  it('dispatches TOGGLE_TODO on done checkbox click', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    const checkboxes = screen.getAllByRole('checkbox')
    const doneToggle = checkboxes.find(cb => cb.closest('.todo-check'))
    await user.click(doneToggle)
    expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_TODO', payload: { id: 1 } })
  })

  it('dispatches DELETE_TODO on delete button click', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    await user.click(screen.getByTitle('Delete'))
    expect(dispatch).toHaveBeenCalledWith({ type: 'DELETE_TODO', payload: { id: 1 } })
  })

  it('enters edit mode on double-click and saves on Enter', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    await user.dblClick(screen.getByText('Buy groceries'))
    const input = screen.getByDisplayValue('Buy groceries')
    expect(input).toBeInTheDocument()
    await user.clear(input)
    await user.type(input, 'Updated text')
    await user.keyboard('{Enter}')
    expect(dispatch).toHaveBeenCalledWith({ type: 'EDIT_TODO', payload: { id: 1, text: 'Updated text' } })
  })

  it('cancels edit on Escape', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    await user.dblClick(screen.getByText('Buy groceries'))
    await user.keyboard('{Escape}')
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('shows overdue badge when due date is past', () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    const overdue = { ...baseTodo, dueDate: yesterday }
    render(<TodoItem todo={overdue} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText(/⚠/)).toBeInTheDocument()
  })

  it('calls onToggleSelect when selection checkbox clicked', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={onToggle} dragHandleProps={{}} isDragOver={false} />)
    const checkboxes = screen.getAllByRole('checkbox')
    const selCheckbox = checkboxes.find(cb => cb.classList.contains('select-checkbox'))
    await user.click(selCheckbox)
    expect(onToggle).toHaveBeenCalledWith(1)
  })
})
