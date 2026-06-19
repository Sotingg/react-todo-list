import { useState, useRef, useEffect } from 'react'

function formatDueDate(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const month = d.getMonth() + 1
  const day = d.getDate()
  const label = `${month}月${day}日`

  if (d < today) return { text: `⚠ ${label}`, className: 'overdue' }
  if (d.getTime() === today.getTime()) return { text: `📅 今天`, className: 'today' }
  if (d.getTime() === tomorrow.getTime()) return { text: `📅 明天`, className: 'tomorrow' }
  return { text: label, className: '' }
}

export function TodoItem({ todo, dispatch, isSelected, onToggleSelect, dragHandleProps, isDragOver }) {
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(todo.text)
  const inputRef = useRef(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  const saveEdit = () => {
    const trimmed = editText.trim()
    if (trimmed && trimmed !== todo.text) {
      dispatch({ type: 'EDIT_TODO', payload: { id: todo.id, text: trimmed } })
    }
    setEditing(false)
    setEditText(trimmed || todo.text)
  }

  const cancelEdit = () => {
    setEditing(false)
    setEditText(todo.text)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') saveEdit()
    if (e.key === 'Escape') cancelEdit()
  }

  const dueInfo = formatDueDate(todo.dueDate)

  return (
    <li className={`todo-item ${todo.done ? 'done' : ''} ${isDragOver ? 'drag-over' : ''}`}>
      <span className="drag-handle" {...dragHandleProps}>⠿</span>

      <input
        type="checkbox"
        className="select-checkbox"
        checked={isSelected}
        onChange={() => onToggleSelect(todo.id)}
        title="Select for batch actions"
      />

      <label className="todo-check">
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => dispatch({ type: 'TOGGLE_TODO', payload: { id: todo.id } })}
        />
        <span className="checkmark" />
      </label>

      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <input
            ref={inputRef}
            className="todo-edit-input"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <div>
            <span className="todo-text" onDoubleClick={() => { if (!todo.done) setEditing(true) }}>
              {todo.text}
            </span>
            {todo.tags.length > 0 && (
              <div className="todo-tags">
                {todo.tags.map(tag => (
                  <span key={tag} className="todo-tag">{tag}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {dueInfo && !todo.done && (
        <span className={`due-date ${dueInfo.className}`} title="Due date">
          {dueInfo.text}
        </span>
      )}
      {dueInfo && todo.done && (
        <span className="due-date" style={{ opacity: 0.5 }}>{dueInfo.text.replace('⚠ ', '')}</span>
      )}

      <button className="delete-btn" onClick={() => dispatch({ type: 'DELETE_TODO', payload: { id: todo.id } })} title="Delete">
        ×
      </button>
    </li>
  )
}
