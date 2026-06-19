import { describe, it, expect } from 'vitest'
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from './SearchBar'

describe('SearchBar', () => {
  it('renders input with placeholder', () => {
    render(<SearchBar value="" onChange={() => {}} />)
    expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument()
  })

  it('calls onChange on user input', async () => {
    const user = userEvent.setup()
    let value = ''
    function Wrapper() {
      const [searchValue, setSearchValue] = useState('')
      return (
        <SearchBar
          value={searchValue}
          onChange={(v) => {
            value = v
            setSearchValue(v)
          }}
        />
      )
    }
    render(<Wrapper />)

    await user.type(screen.getByPlaceholderText(/search/i), 'hello')
    expect(value).toBe('hello')
  })

  it('displays current value', () => {
    render(<SearchBar value="existing" onChange={() => {}} />)
    expect(screen.getByDisplayValue('existing')).toBeInTheDocument()
  })
})
