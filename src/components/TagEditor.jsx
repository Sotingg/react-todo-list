import { useState } from 'react'
import { useTags } from '../hooks/useTags'

export function TagEditor({ isOpen, onClose }) {
  const { allTags, customTags, addCustomTag, removeCustomTag } = useTags()
  const [input, setInput] = useState('')

  const handleAdd = () => {
    if (addCustomTag(input)) setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleAdd() }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3>Manage Tags</h3>
        <div className="tag-editor-list">
          {allTags.map(tag => (
            <span key={tag} className={`tag-editor-item ${!customTags.includes(tag) ? 'preset' : ''}`}>
              {tag}
              {customTags.includes(tag) && (
                <button className="remove-tag" onClick={() => removeCustomTag(tag)} title="Remove tag">x</button>
              )}
            </span>
          ))}
        </div>
        <div className="tag-editor-add">
          <input type="text" placeholder="New tag name" value={input}
            onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} />
          <button className="batch-btn" onClick={handleAdd}>Add</button>
        </div>
        <button className="modal-close" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
