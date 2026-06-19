import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TagEditor } from './TagEditor'

describe('TagEditor', () => {
  beforeEach(() => { localStorage.clear() })

  it('renders nothing when closed', () => {
    const { container } = render(<TagEditor isOpen={false} onClose={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders preset tags when open', () => {
    render(<TagEditor isOpen={true} onClose={vi.fn()} />)
    expect(screen.getByText('work')).toBeInTheDocument()
    expect(screen.getByText('personal')).toBeInTheDocument()
  })

  it('can add a custom tag', async () => {
    const user = userEvent.setup()
    render(<TagEditor isOpen={true} onClose={vi.fn()} />)
    await user.type(screen.getByPlaceholderText(/new tag/i), 'urgent')
    await user.click(screen.getByText(/add/i))
    expect(screen.getByText('urgent')).toBeInTheDocument()
  })

  it('calls onClose on close button', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TagEditor isOpen={true} onClose={onClose} />)
    await user.click(screen.getByText(/close/i))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
