import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoInput } from './TodoInput'

describe('TodoInput', () => {
  it('calls onAdd with text, tags, and dueDate on submit', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<TodoInput allTags={['work', 'personal']} onAdd={onAdd} />)
    await user.type(screen.getByPlaceholderText(/needs to be done/i), 'New task')
    await user.click(screen.getByText('work'))
    await user.click(screen.getByRole('button', { name: '+' }))
    expect(onAdd).toHaveBeenCalledWith('New task', ['work'], null)
  })

  it('does not call onAdd for empty text', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<TodoInput allTags={['work']} onAdd={onAdd} />)
    await user.click(screen.getByRole('button', { name: '+' }))
    expect(onAdd).not.toHaveBeenCalled()
  })
})
