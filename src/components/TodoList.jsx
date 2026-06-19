import { useState, useCallback } from 'react'
import { TodoItem } from './TodoItem'

export function TodoList({ todos, dispatch, selectedIds, onToggleSelect, reorderEnabled }) {
  const [dragIndex, setDragIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  const handleDragStart = useCallback((e, index) => {
    if (!reorderEnabled) return
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', '')
    requestAnimationFrame(() => {
      e.target.closest('.todo-item')?.classList.add('dragging')
    })
  }, [reorderEnabled])

  const handleDragOver = useCallback((e, index) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (index !== dragOverIndex) {
      setDragOverIndex(index)
    }
  }, [dragOverIndex])

  const handleDragEnd = useCallback(() => {
    if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
      dispatch({ type: 'REORDER', payload: { fromIndex: dragIndex, toIndex: dragOverIndex } })
    }
    setDragIndex(null)
    setDragOverIndex(null)
  }, [dragIndex, dragOverIndex, dispatch])

  if (todos.length === 0) {
    return <ul className="todo-list"><li className="empty-msg">Nothing here!</li></ul>
  }

  return (
    <ul className="todo-list">
      {todos.map((todo, index) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          dispatch={dispatch}
          isSelected={selectedIds.has(todo.id)}
          onToggleSelect={onToggleSelect}
          dragHandleProps={reorderEnabled ? {
            draggable: true,
            onDragStart: (e) => handleDragStart(e, index),
            onDragOver: (e) => handleDragOver(e, index),
            onDragEnd: handleDragEnd,
            onDragLeave: () => setDragOverIndex(null),
          } : {}}
          isDragOver={dragOverIndex === index && dragIndex !== index}
        />
      ))}
    </ul>
  )
}
