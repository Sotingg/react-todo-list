import { useState, useMemo, useCallback } from 'react'
import { useTodos } from './hooks/useTodos'
import { useTags } from './hooks/useTags'
import { ThemeToggle } from './components/ThemeToggle'
import { SearchBar } from './components/SearchBar'
import { TodoInput } from './components/TodoInput'
import { BatchActions } from './components/BatchActions'
import { TodoList } from './components/TodoList'
import { TodoFooter } from './components/TodoFooter'
import { TagEditor } from './components/TagEditor'
import './App.css'

function App() {
  const { todos, dispatch } = useTodos()
  const { allTags, customTags, addCustomTag, removeCustomTag } = useTags()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [tagEditorOpen, setTagEditorOpen] = useState(false)

  // Derive filtered + searched + sorted list
  const visibleTodos = useMemo(() => {
    let result = [...todos]

    // Search: support text search and #tag filter
    if (search.trim()) {
      const tagMatch = search.match(/^#(\S+)/)
      if (tagMatch) {
        const tag = tagMatch[1].toLowerCase()
        result = result.filter(t => t.tags.some(tg => tg.toLowerCase() === tag))
      } else {
        const q = search.toLowerCase()
        result = result.filter(t => t.text.toLowerCase().includes(q))
      }
    }

    // Filter by status
    if (filter === 'active') result = result.filter(t => !t.done)
    if (filter === 'done') result = result.filter(t => t.done)

    return result
  }, [todos, search, filter])

  const { remaining, hasCompleted } = useMemo(() => {
    let rem = 0, hasDone = false
    for (const t of todos) { t.done ? hasDone = true : rem++ }
    return { remaining: rem, hasCompleted: hasDone }
  }, [todos])

  const handleAdd = useCallback((text, tags, dueDate) => {
    dispatch({ type: 'ADD_TODO', payload: { text, tags, dueDate } })
  }, [dispatch])

  const handleToggleSelect = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }, [])

  const handleSelectAll = useCallback(() => {
    setSelectedIds(new Set(visibleTodos.map(t => t.id)))
  }, [visibleTodos])

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set())
  }, [])

  const handleBatchToggle = useCallback((done) => {
    dispatch({ type: 'BATCH_TOGGLE', payload: { ids: [...selectedIds], done } })
    setSelectedIds(new Set())
  }, [dispatch, selectedIds])

  const handleBatchDelete = useCallback(() => {
    dispatch({ type: 'BATCH_DELETE', payload: { ids: [...selectedIds] } })
    setSelectedIds(new Set())
  }, [dispatch, selectedIds])

  const allSelected = visibleTodos.length > 0 && selectedIds.size === visibleTodos.length

  return (
    <div className="app">
      <div className="header-bar">
        <button className="batch-btn" onClick={() => setTagEditorOpen(true)} style={{ marginRight: 8 }}>
          Tags
        </button>
        <ThemeToggle />
      </div>

      <h1>todo list</h1>

      <SearchBar value={search} onChange={setSearch} />

      <TodoInput allTags={allTags} onAdd={handleAdd} />

      <BatchActions
        selectedCount={selectedIds.size}
        totalCount={visibleTodos.length}
        allSelected={allSelected}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onBatchToggle={handleBatchToggle}
        onBatchDelete={handleBatchDelete}
      />

      <TodoList
        todos={visibleTodos}
        dispatch={dispatch}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        reorderEnabled={!search.trim() && filter === 'all'}
      />

      {todos.length > 0 && (
        <TodoFooter
          remaining={remaining}
          filter={filter}
          onFilterChange={setFilter}
          hasCompleted={hasCompleted}
          onClearDone={() => dispatch({ type: 'CLEAR_DONE' })}
        />
      )}

      <TagEditor isOpen={tagEditorOpen} onClose={() => setTagEditorOpen(false)}
        allTags={allTags} customTags={customTags}
        addCustomTag={addCustomTag} removeCustomTag={removeCustomTag} />
    </div>
  )
}

export default App
