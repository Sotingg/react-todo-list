import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TagEditor } from './TagEditor'

const PRESET = ['work', 'personal', 'study', 'health', 'shopping']

function defaultProps(overrides = {}) {
  return {
    isOpen: true,
    onClose: vi.fn(),
    allTags: PRESET,
    customTags: [],
    addCustomTag: vi.fn(() => true),
    removeCustomTag: vi.fn(),
    ...overrides,
  }
}

describe('TagEditor', () => {
  it('renders nothing when closed', () => {
    const { container } = render(<TagEditor {...defaultProps({ isOpen: false })} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders preset tags when open', () => {
    render(<TagEditor {...defaultProps()} />)
    expect(screen.getByText('work')).toBeInTheDocument()
    expect(screen.getByText('personal')).toBeInTheDocument()
  })

  it('can add a custom tag', async () => {
    const user = userEvent.setup()
    const addCustomTag = vi.fn(() => true)
    render(<TagEditor {...defaultProps({ addCustomTag, customTags: [] })} />)
    await user.type(screen.getByPlaceholderText(/new tag/i), 'urgent')
    await user.click(screen.getByText(/add/i))
    expect(addCustomTag).toHaveBeenCalledWith('urgent')
  })

  it('calls onClose on close button', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TagEditor {...defaultProps({ onClose })} />)
    await user.click(screen.getByText(/close/i))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
