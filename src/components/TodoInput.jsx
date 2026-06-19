import { useState } from 'react'

export function TodoInput({ allTags, onAdd }) {
  const [text, setText] = useState('')
  const [selectedTags, setSelectedTags] = useState([])
  const [dueDate, setDueDate] = useState('')

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onAdd(trimmed, selectedTags, dueDate || null)
    setText('')
    setSelectedTags([])
    setDueDate('')
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <div className="add-row">
        <input type="text" className="add-input" placeholder="What needs to be done?"
          value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        <button type="submit" className="add-btn">+</button>
      </div>
      <div className="add-meta">
        <input type="date" className="add-date" value={dueDate}
          onChange={(e) => setDueDate(e.target.value)} />
        <div className="tag-select">
          {allTags.map(tag => (
            <span key={tag}
              className={`tag-chip ${selectedTags.includes(tag) ? 'selected' : ''}`}
              onClick={() => toggleTag(tag)}>{tag}</span>
          ))}
        </div>
      </div>
    </form>
  )
}
