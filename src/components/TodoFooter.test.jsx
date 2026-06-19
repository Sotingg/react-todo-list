import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoFooter } from './TodoFooter'

describe('TodoFooter', () => {
  it('shows remaining count', () => {
    render(<TodoFooter remaining={3} filter="all" onFilterChange={vi.fn()}
      hasCompleted={true} onClearDone={vi.fn()} />)
    expect(screen.getByText(/3 items left/i)).toBeInTheDocument()
  })

  it('shows singular for 1 item', () => {
    render(<TodoFooter remaining={1} filter="all" onFilterChange={vi.fn()}
      hasCompleted={true} onClearDone={vi.fn()} />)
    expect(screen.getByText(/1 item left/i)).toBeInTheDocument()
  })

  it('calls onFilterChange on filter click', async () => {
    const user = userEvent.setup()
    const onFilter = vi.fn()
    render(<TodoFooter remaining={0} filter="all" onFilterChange={onFilter}
      hasCompleted={false} onClearDone={vi.fn()} />)
    await user.click(screen.getByText('active'))
    expect(onFilter).toHaveBeenCalledWith('active')
  })

  it('shows clear completed only when hasCompleted', () => {
    const { rerender } = render(<TodoFooter remaining={0} filter="all" onFilterChange={vi.fn()}
      hasCompleted={true} onClearDone={vi.fn()} />)
    expect(screen.getByText(/clear completed/i)).toBeInTheDocument()
    rerender(<TodoFooter remaining={0} filter="all" onFilterChange={vi.fn()}
      hasCompleted={false} onClearDone={vi.fn()} />)
    expect(screen.queryByText(/clear completed/i)).not.toBeInTheDocument()
  })
})
