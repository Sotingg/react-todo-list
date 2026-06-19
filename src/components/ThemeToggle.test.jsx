import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('renders current theme mode', () => {
    localStorage.setItem('theme', 'dark')
    render(<ThemeToggle />)
    expect(screen.getByText(/dark/i)).toBeInTheDocument()
  })

  it('cycles theme on click', async () => {
    const user = userEvent.setup()
    localStorage.setItem('theme', 'light')
    render(<ThemeToggle />)

    await user.click(screen.getByRole('button'))
    expect(localStorage.getItem('theme')).toBe('dark')

    await user.click(screen.getByRole('button'))
    expect(localStorage.getItem('theme')).toBe('system')

    await user.click(screen.getByRole('button'))
    expect(localStorage.getItem('theme')).toBe('light')
  })
})
