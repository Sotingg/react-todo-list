import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BatchActions } from './BatchActions'

describe('BatchActions', () => {
  it('shows selected count', () => {
    render(<BatchActions selectedCount={3} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={vi.fn()} />)
    expect(screen.getByText(/3.*selected/i)).toBeInTheDocument()
  })

  it('hides when no items', () => {
    const { container } = render(<BatchActions selectedCount={0} totalCount={0} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('calls onBatchDelete on button click', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<BatchActions selectedCount={2} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={onDelete} />)
    await user.click(screen.getByText(/delete selected/i))
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('calls onBatchToggle with true on mark done click', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<BatchActions selectedCount={2} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={onToggle} onBatchDelete={vi.fn()} />)
    await user.click(screen.getByText(/mark done/i))
    expect(onToggle).toHaveBeenCalledWith(true)
  })
})
