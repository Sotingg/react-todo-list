# Todo Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance existing React todo app with 7 features: inline editing, due dates, drag-and-drop sort, tags, search, batch operations, and dark mode.

**Architecture:** Refactor single-file App.jsx into custom hooks (useTodos/useTheme/useTags) + 8 focused components. State managed via useReducer + localStorage. Zero external dependencies beyond React 19; DnD uses native HTML5 API; theming via CSS custom properties.

**Tech Stack:** React 19.2, Vite 8, Vitest + @testing-library/react, vanilla CSS (CSS custom properties for theming).

## Global Constraints

- Zero new runtime dependencies — DnD uses HTML5 native API
- localStorage for all persistence (todos, theme, custom tags)
- CSS custom properties for theming (`[data-theme="dark"]`)
- All new code in `src/hooks/` and `src/components/` directories
- Existing `index.css` (reset) and `main.jsx` (entry) remain unchanged
- Node >= 18, no TypeScript (plain .jsx)

---

### Task 1: Test Infrastructure Setup

**Files:**
- Create: `vitest.config.js`
- Create: `src/test/setup.js`
- Modify: `package.json` (add test script + dependencies)

**Interfaces:**
- Produces: Test runner `npm test` / `npm run test:run` for all subsequent tasks

- [ ] **Step 1: Install test dependencies**

```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 2: Create vitest.config.js**

```javascript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    globals: true,
  },
})
```

- [ ] **Step 3: Create src/test/setup.js**

```javascript
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 4: Update package.json scripts**

In `package.json`, add to `"scripts"`:
```json
"test": "vitest",
"test:run": "vitest run"
```

- [ ] **Step 5: Verify test infrastructure works**

Create a temporary sanity test to verify:

```bash
echo "import { describe, it, expect } from 'vitest'\ndescribe('sanity', () => {\n  it('works', () => {\n    expect(1 + 1).toBe(2)\n  })\n})" > src/test/sanity.test.js
npx vitest run
```

Expected: 1 test passes. Then delete the sanity test.

```bash
rm src/test/sanity.test.js
```

- [ ] **Step 6: Commit**

```bash
git add vitest.config.js src/test/setup.js package.json package-lock.json
git commit -m "chore: add vitest + testing-library test infrastructure"
```

---

### Task 2: useTheme Hook (TDD)

**Files:**
- Create: `src/hooks/useTheme.js`
- Create: `src/hooks/useTheme.test.js`

**Interfaces:**
- Produces:
  ```js
  function useTheme(): {
    theme: 'light' | 'dark' | 'system',
    resolvedTheme: 'light' | 'dark',
    setTheme: (mode: 'light' | 'dark' | 'system') => void,
    cycleTheme: () => void,  // light → dark → system → light
  }
  ```
- Side effects: sets `data-theme` attribute on `<html>`, persists to `localStorage('theme')`, listens to `matchMedia('(prefers-color-scheme: dark)')` when mode is `'system'`

- [ ] **Step 1: Write the failing test**

```javascript
// src/hooks/useTheme.test.js
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTheme } from './useTheme'

describe('useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to system mode when no stored preference', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('system')
  })

  it('reads stored theme from localStorage', () => {
    localStorage.setItem('theme', 'dark')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('cycleTheme cycles light → dark → system → light', () => {
    localStorage.setItem('theme', 'light')
    const { result } = renderHook(() => useTheme())
    
    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('dark')
    
    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('system')
    
    act(() => result.current.cycleTheme())
    expect(result.current.theme).toBe('light')
  })

  it('setTheme sets specific mode', () => {
    const { result } = renderHook(() => useTheme())
    
    act(() => result.current.setTheme('dark'))
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })

  it('sets data-theme attribute on html element', () => {
    const { result } = renderHook(() => useTheme())
    
    act(() => result.current.setTheme('dark'))
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('resolvedTheme returns actual light/dark value', () => {
    const { result } = renderHook(() => useTheme())
    
    act(() => result.current.setTheme('dark'))
    expect(result.current.resolvedTheme).toBe('dark')
    
    act(() => result.current.setTheme('light'))
    expect(result.current.resolvedTheme).toBe('light')
  })

  it('resolvedTheme in system mode uses matchMedia', () => {
    // Mock matchMedia to return dark preference
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: true, // prefers dark
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    
    localStorage.setItem('theme', 'system')
    const { result } = renderHook(() => useTheme())
    
    expect(result.current.theme).toBe('system')
    expect(result.current.resolvedTheme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('persists theme choice to localStorage', () => {
    const { result } = renderHook(() => useTheme())
    
    act(() => result.current.setTheme('dark'))
    expect(localStorage.getItem('theme')).toBe('dark')
    
    act(() => result.current.setTheme('system'))
    expect(localStorage.getItem('theme')).toBe('system')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/hooks/useTheme.test.js
```

Expected: All tests fail (module not found).

- [ ] **Step 3: Write minimal implementation**

```javascript
// src/hooks/useTheme.js
import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'theme'
const MODES = ['light', 'dark', 'system']

function getSystemPreference() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTheme(mode) {
  return mode === 'system' ? getSystemPreference() : mode
}

function applyTheme(resolved) {
  document.documentElement.setAttribute('data-theme', resolved)
}

export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored && MODES.includes(stored) ? stored : 'system'
  })

  const resolvedTheme = resolveTheme(theme)

  useEffect(() => {
    applyTheme(resolvedTheme)
  }, [resolvedTheme])

  // Listen for system preference changes when in 'system' mode
  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme(getSystemPreference())
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  const setTheme = useCallback((mode) => {
    setThemeState(mode)
    localStorage.setItem(STORAGE_KEY, mode)
  }, [])

  const cycleTheme = useCallback(() => {
    setThemeState(prev => {
      const idx = MODES.indexOf(prev)
      const next = MODES[(idx + 1) % MODES.length]
      localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }, [])

  return { theme, resolvedTheme, setTheme, cycleTheme }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/hooks/useTheme.test.js
```

Expected: All 8 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useTheme.js src/hooks/useTheme.test.js
git commit -m "feat: add useTheme hook (light/dark/system modes)"
```

---

### Task 3: useTags Hook (TDD)

**Files:**
- Create: `src/hooks/useTags.js`
- Create: `src/hooks/useTags.test.js`

**Interfaces:**
- Produces:
  ```js
  function useTags(): {
    allTags: string[],
    customTags: string[],
    addCustomTag: (tag: string) => boolean,  // false if duplicate
    removeCustomTag: (tag: string) => void,
  }
  ```
- Preset tags: `['work', 'personal', 'study', 'health', 'shopping']`

- [ ] **Step 1: Write the failing test**

```javascript
// src/hooks/useTags.test.js
import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTags } from './useTags'

describe('useTags', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('includes preset tags in allTags', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.allTags).toEqual(
      expect.arrayContaining(['work', 'personal', 'study', 'health', 'shopping'])
    )
  })

  it('starts with empty custom tags', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.customTags).toEqual([])
  })

  it('addCustomTag adds a new tag', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    expect(result.current.customTags).toContain('urgent')
    expect(result.current.allTags).toContain('urgent')
  })

  it('addCustomTag returns false for duplicate (case-insensitive)', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    const ok = result.current.addCustomTag('URGENT')
    expect(ok).toBe(false)
    const count = result.current.customTags.filter(t => t === 'urgent').length
    expect(count).toBe(1)
  })

  it('addCustomTag returns false for preset tag', () => {
    const { result } = renderHook(() => useTags())
    const ok = result.current.addCustomTag('work')
    expect(ok).toBe(false)
  })

  it('addCustomTag trims and rejects empty/whitespace', () => {
    const { result } = renderHook(() => useTags())
    expect(result.current.addCustomTag('')).toBe(false)
    expect(result.current.addCustomTag('   ')).toBe(false)
  })

  it('removeCustomTag removes only custom tags', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    act(() => result.current.removeCustomTag('urgent'))
    expect(result.current.customTags).not.toContain('urgent')
    // Preset should still be in allTags
    expect(result.current.allTags).toContain('work')
  })

  it('persists custom tags to localStorage', () => {
    const { result } = renderHook(() => useTags())
    act(() => result.current.addCustomTag('urgent'))
    // Rerender: custom tags restored from localStorage
    const { result: r2 } = renderHook(() => useTags())
    expect(r2.current.customTags).toContain('urgent')
  })
})
```

- [ ] **Step 2: Run tests — verify fail**

```bash
npx vitest run src/hooks/useTags.test.js
```

- [ ] **Step 3: Write implementation**

```javascript
// src/hooks/useTags.js
import { useState, useCallback } from 'react'

const STORAGE_KEY = 'customTags'
const PRESET_TAGS = ['work', 'personal', 'study', 'health', 'shopping']

function loadCustomTags() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCustomTags(tags) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tags))
}

export function useTags() {
  const [customTags, setCustomTags] = useState(loadCustomTags)

  const allTags = [...PRESET_TAGS, ...customTags]

  const addCustomTag = useCallback((tag) => {
    const trimmed = tag.trim()
    if (!trimmed) return false
    const lower = trimmed.toLowerCase()
    const exists = allTags.some(t => t.toLowerCase() === lower)
    if (exists) return false
    setCustomTags(prev => {
      const next = [...prev, trimmed]
      saveCustomTags(next)
      return next
    })
    return true
  }, [allTags])

  const removeCustomTag = useCallback((tag) => {
    setCustomTags(prev => {
      const next = prev.filter(t => t !== tag)
      saveCustomTags(next)
      return next
    })
  }, [])

  return { allTags, customTags, addCustomTag, removeCustomTag }
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
npx vitest run src/hooks/useTags.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useTags.js src/hooks/useTags.test.js
git commit -m "feat: add useTags hook (preset + custom tags)"
```

---

### Task 4: useTodos Hook with Reducer (TDD)

**Files:**
- Create: `src/hooks/useTodos.js`
- Create: `src/hooks/useTodos.test.js`

**Interfaces:**
- Produces:
  ```js
  function useTodos(): {
    todos: Todo[],
    dispatch: (action: TodoAction) => void,
  }
  ```
- Todo shape: `{ id: number, text: string, done: boolean, tags: string[], dueDate: string|null, order: number, createdAt: number }`
- Actions: `ADD_TODO`, `EDIT_TODO`, `TOGGLE_TODO`, `DELETE_TODO`, `CLEAR_DONE`, `REORDER`, `BATCH_TOGGLE`, `BATCH_DELETE`

- [ ] **Step 1: Write the failing tests**

```javascript
// src/hooks/useTodos.test.js
import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTodos, todoReducer } from './useTodos'

describe('todoReducer', () => {
  const sample = [
    { id: 1, text: 'Buy milk', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
    { id: 2, text: 'Read book', done: true, tags: ['study'], dueDate: null, order: 1, createdAt: 1001 },
  ]

  it('ADD_TODO adds a new todo with correct shape', () => {
    const state = todoReducer([], {
      type: 'ADD_TODO',
      payload: { text: 'Hello', tags: ['work'], dueDate: '2026-06-20' },
    })
    expect(state).toHaveLength(1)
    expect(state[0].text).toBe('Hello')
    expect(state[0].tags).toEqual(['work'])
    expect(state[0].dueDate).toBe('2026-06-20')
    expect(state[0].done).toBe(false)
    expect(state[0].id).toBeTypeOf('number')
  })

  it('EDIT_TODO changes text', () => {
    const state = todoReducer(sample, { type: 'EDIT_TODO', payload: { id: 1, text: 'Updated' } })
    expect(state[0].text).toBe('Updated')
    expect(state[1].text).toBe('Read book') // unchanged
  })

  it('EDIT_TODO rejects empty/whitespace text', () => {
    const state = todoReducer(sample, { type: 'EDIT_TODO', payload: { id: 1, text: '  ' } })
    expect(state[0].text).toBe('Buy milk') // unchanged
  })

  it('TOGGLE_TODO flips done', () => {
    const state = todoReducer(sample, { type: 'TOGGLE_TODO', payload: { id: 1 } })
    expect(state[0].done).toBe(true)
  })

  it('DELETE_TODO removes todo', () => {
    const state = todoReducer(sample, { type: 'DELETE_TODO', payload: { id: 1 } })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(2)
  })

  it('CLEAR_DONE removes completed todos', () => {
    const state = todoReducer(sample, { type: 'CLEAR_DONE' })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(1)
  })

  it('REORDER moves todo from one index to another', () => {
    const three = [
      { id: 1, text: 'A', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
      { id: 2, text: 'B', done: false, tags: [], dueDate: null, order: 1, createdAt: 1001 },
      { id: 3, text: 'C', done: false, tags: [], dueDate: null, order: 2, createdAt: 1002 },
    ]
    const state = todoReducer(three, { type: 'REORDER', payload: { fromIndex: 0, toIndex: 2 } })
    expect(state[0].id).toBe(2) // B
    expect(state[1].id).toBe(3) // C
    expect(state[2].id).toBe(1) // A
    // order fields updated
    expect(state[0].order).toBe(0)
    expect(state[1].order).toBe(1)
    expect(state[2].order).toBe(2)
  })

  it('BATCH_TOGGLE sets done on multiple todos', () => {
    const state = todoReducer(sample, { type: 'BATCH_TOGGLE', payload: { ids: [1, 2], done: false } })
    expect(state[0].done).toBe(false)
    expect(state[1].done).toBe(false)
  })

  it('BATCH_DELETE removes multiple todos', () => {
    const state = todoReducer(sample, { type: 'BATCH_DELETE', payload: { ids: [1] } })
    expect(state).toHaveLength(1)
    expect(state[0].id).toBe(2)
  })
})

describe('useTodos', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('loads initial state from localStorage', () => {
    const saved = [{ id: 1, text: 'Saved', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 }]
    localStorage.setItem('todos', JSON.stringify(saved))
    const { result } = renderHook(() => useTodos())
    expect(result.current.todos).toHaveLength(1)
    expect(result.current.todos[0].text).toBe('Saved')
  })

  it('falls back to empty array on corrupt localStorage', () => {
    localStorage.setItem('todos', 'not-json')
    const { result } = renderHook(() => useTodos())
    expect(result.current.todos).toEqual([])
  })

  it('persists todos to localStorage after dispatch', () => {
    const { result } = renderHook(() => useTodos())
    act(() => {
      result.current.dispatch({ type: 'ADD_TODO', payload: { text: 'Test', tags: [], dueDate: null } })
    })
    const stored = JSON.parse(localStorage.getItem('todos'))
    expect(stored).toHaveLength(1)
    expect(stored[0].text).toBe('Test')
  })
})
```

- [ ] **Step 2: Run tests — verify fail**

```bash
npx vitest run src/hooks/useTodos.test.js
```

- [ ] **Step 3: Write implementation**

```javascript
// src/hooks/useTodos.js
import { useReducer, useEffect } from 'react'

const STORAGE_KEY = 'todos'

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function todoReducer(state, action) {
  switch (action.type) {
    case 'ADD_TODO': {
      const { text, tags, dueDate } = action.payload
      const maxOrder = state.reduce((max, t) => Math.max(max, t.order), -1)
      return [...state, {
        id: Date.now(),
        text,
        done: false,
        tags: tags || [],
        dueDate: dueDate || null,
        order: maxOrder + 1,
        createdAt: Date.now(),
      }]
    }

    case 'EDIT_TODO': {
      const { id, text } = action.payload
      if (!text.trim()) return state
      return state.map(t => t.id === id ? { ...t, text: text.trim() } : t)
    }

    case 'TOGGLE_TODO':
      return state.map(t => t.id === action.payload.id ? { ...t, done: !t.done } : t)

    case 'DELETE_TODO':
      return state.filter(t => t.id !== action.payload.id)

    case 'CLEAR_DONE':
      return state.filter(t => !t.done)

    case 'REORDER': {
      const { fromIndex, toIndex } = action.payload
      const reordered = [...state]
      const [moved] = reordered.splice(fromIndex, 1)
      reordered.splice(toIndex, 0, moved)
      return reordered.map((t, i) => ({ ...t, order: i }))
    }

    case 'BATCH_TOGGLE': {
      const { ids, done } = action.payload
      const idSet = new Set(ids)
      return state.map(t => idSet.has(t.id) ? { ...t, done } : t)
    }

    case 'BATCH_DELETE': {
      const idSet = new Set(action.payload.ids)
      return state.filter(t => !idSet.has(t.id))
    }

    default:
      return state
  }
}

export function useTodos() {
  const [todos, dispatch] = useReducer(todoReducer, null, loadTodos)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  return { todos, dispatch }
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
npx vitest run src/hooks/useTodos.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useTodos.js src/hooks/useTodos.test.js
git commit -m "feat: add useTodos hook with reducer (all CRUD + batch + reorder actions)"
```

---

### Task 5: CSS Theme Variables + Base Styles

**Files:**
- Modify: `src/index.css` (add theme-aware body background)
- Modify: `src/App.css` (restructure with CSS custom properties, component styles)

**Interfaces:**
- Consumes: `[data-theme="dark"]` attribute on `<html>` (set by useTheme hook)
- Produces: All CSS classes used by components in Tasks 6-11

- [ ] **Step 1: Update index.css with theme-aware body**

Replace `body { ... }` block in `src/index.css`:

```css
/* src/index.css — keep existing reset, update body */
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  background: var(--bg-page);
  color: var(--text-primary);
  transition: background 0.3s, color 0.3s;
}

#root {
  min-height: 100vh;
}
```

- [ ] **Step 2: Rewrite App.css with CSS custom properties**

Full replacement of `src/App.css`:

```css
/* ===== CSS Custom Properties (Theme) ===== */
:root {
  --bg-page: #f5f5f5;
  --bg-card: #ffffff;
  --bg-hover: #fafafa;
  --bg-input: #ffffff;
  --bg-tag: #f0f0f0;
  --bg-checkbox: #ffffff;

  --text-primary: #333333;
  --text-secondary: #888888;
  --text-muted: #bbbbbb;
  --text-done: #bbbbbb;

  --border: #dddddd;
  --border-light: #f0f0f0;
  --border-focus: #b83f45;

  --accent: #b83f45;
  --accent-hover: #9e353b;
  --accent-light: #f5ebeb;

  --success: #5dc2af;
  --delete: #cc9a9a;
  --delete-hover: #af5b5e;

  --danger-bg: #fff5f5;
  --danger-text: #c0392b;
  --warning-bg: #fff8e1;
  --warning-text: #e67e22;
  --info-bg: #e8f4fd;
  --info-text: #2980b9;

  --shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  --radius: 12px;
  --radius-sm: 8px;
  --radius-xs: 4px;
}

[data-theme="dark"] {
  --bg-page: #1a1a2e;
  --bg-card: #16213e;
  --bg-hover: #1f3060;
  --bg-input: #0f3460;
  --bg-tag: #0f3460;
  --bg-checkbox: #0f3460;

  --text-primary: #e0e0e0;
  --text-secondary: #a0a0a0;
  --text-muted: #666666;
  --text-done: #555555;

  --border: #2a3a5c;
  --border-light: #1f3060;
  --border-focus: #e94560;

  --accent: #e94560;
  --accent-hover: #c73652;
  --accent-light: #2a1530;

  --success: #4db8a0;
  --delete: #996060;
  --delete-hover: #cc7777;

  --danger-bg: #3a1a1a;
  --danger-text: #e74c3c;
  --warning-bg: #3a2a10;
  --warning-text: #f39c12;
  --info-bg: #1a2a3a;
  --info-text: #3498db;

  --shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

/* ===== App Layout ===== */
.app {
  max-width: 520px;
  margin: 60px auto;
  padding: 24px 28px;
  background: var(--bg-card);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  transition: background 0.3s, box-shadow 0.3s;
}

h1 {
  text-align: center;
  font-size: 28px;
  font-weight: 300;
  color: var(--accent);
  margin: 0 0 8px;
  letter-spacing: 2px;
}

/* ===== Header Bar (theme toggle) ===== */
.header-bar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}

/* ===== Theme Toggle ===== */
.theme-toggle {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 13px;
  color: var(--text-secondary);
  background: var(--bg-hover);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-xs);
  cursor: pointer;
  transition: background 0.2s;
}
.theme-toggle:hover {
  background: var(--border);
}

/* ===== Search Bar ===== */
.search-bar {
  margin-bottom: 16px;
}
.search-input {
  width: 100%;
  padding: 10px 16px;
  font-size: 15px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  outline: none;
  transition: border-color 0.2s;
}
.search-input:focus {
  border-color: var(--border-focus);
}
.search-input::placeholder {
  color: var(--text-muted);
}

/* ===== Add Form ===== */
.add-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}
.add-row {
  display: flex;
  gap: 8px;
}
.add-input {
  flex: 1;
  padding: 12px 16px;
  font-size: 16px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  outline: none;
  transition: border-color 0.2s;
}
.add-input:focus {
  border-color: var(--border-focus);
}
.add-input::placeholder {
  color: var(--text-muted);
}
.add-btn {
  width: 48px;
  height: 48px;
  font-size: 24px;
  font-weight: 300;
  color: #fff;
  background: var(--accent);
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.2s;
  flex-shrink: 0;
}
.add-btn:hover {
  background: var(--accent-hover);
}
.add-meta {
  display: flex;
  gap: 8px;
  align-items: center;
}
.add-date {
  padding: 6px 10px;
  font-size: 13px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  outline: none;
}
.add-date:focus {
  border-color: var(--border-focus);
}
.tag-select {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.tag-chip {
  padding: 3px 10px;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-tag);
  border: 1px solid var(--border-light);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s;
  user-select: none;
}
.tag-chip:hover {
  border-color: var(--border);
}
.tag-chip.selected {
  color: #fff;
  background: var(--accent);
  border-color: var(--accent);
}

/* ===== Batch Actions ===== */
.batch-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 8px;
  background: var(--bg-hover);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}
.batch-bar .select-all-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
}
.batch-btn {
  padding: 4px 12px;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  cursor: pointer;
  transition: all 0.15s;
}
.batch-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.batch-btn.danger:hover {
  border-color: var(--danger-text);
  color: var(--danger-text);
}

/* ===== Todo List ===== */
.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--border-light);
  transition: background 0.15s, opacity 0.15s;
}
.todo-item:hover {
  background: var(--bg-hover);
  border-radius: 6px;
}
.todo-item.dragging {
  opacity: 0.4;
}
.todo-item.drag-over {
  border-top: 2px solid var(--info-text);
}
.todo-item.done .todo-text {
  text-decoration: line-through;
  color: var(--text-done);
}

/* Drag handle */
.drag-handle {
  cursor: grab;
  color: var(--text-muted);
  font-size: 18px;
  letter-spacing: 1px;
  user-select: none;
  padding: 0 2px;
  line-height: 1;
  flex-shrink: 0;
}
.drag-handle:active {
  cursor: grabbing;
}

/* Select checkbox */
.select-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
  cursor: pointer;
  flex-shrink: 0;
}

/* Custom checkbox (done toggle) */
.todo-check {
  position: relative;
  display: flex;
  align-items: center;
  cursor: pointer;
  flex-shrink: 0;
}
.todo-check input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}
.checkmark {
  width: 24px;
  height: 24px;
  border: 2px solid var(--border);
  border-radius: 50%;
  display: inline-block;
  transition: border-color 0.2s, background 0.2s;
  position: relative;
}
.todo-check input:checked + .checkmark {
  border-color: var(--success);
  background: var(--success);
}
.todo-check input:checked + .checkmark::after {
  content: '';
  position: absolute;
  top: 4px;
  left: 8px;
  width: 5px;
  height: 10px;
  border: solid #fff;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}
.todo-check:hover .checkmark {
  border-color: var(--text-secondary);
}

/* Todo text */
.todo-text {
  flex: 1;
  font-size: 16px;
  color: var(--text-primary);
  word-break: break-word;
  cursor: default;
}
.todo-edit-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 16px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border-focus);
  border-radius: var(--radius-xs);
  outline: none;
}

/* Tags on todo items */
.todo-tags {
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
  margin-top: 2px;
}
.todo-tag {
  padding: 1px 8px;
  font-size: 11px;
  color: var(--info-text);
  background: var(--info-bg);
  border-radius: 10px;
}

/* Due date */
.due-date {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  white-space: nowrap;
  flex-shrink: 0;
}
.due-date.overdue {
  color: var(--danger-text);
  background: var(--danger-bg);
}
.due-date.today {
  color: var(--warning-text);
  background: var(--warning-bg);
}
.due-date.tomorrow {
  color: #b8860b;
  background: #fffde8;
}
[data-theme="dark"] .due-date.tomorrow {
  color: #f0d060;
  background: #3a3020;
}

/* Delete button */
.delete-btn {
  width: 28px;
  height: 28px;
  font-size: 18px;
  color: var(--delete);
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: color 0.2s, background 0.2s;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}
.delete-btn:hover {
  color: var(--delete-hover);
  background: var(--accent-light);
}

/* Empty state */
.empty-msg {
  text-align: center;
  padding: 32px 0;
  color: var(--text-muted);
  font-size: 15px;
  border-bottom: none !important;
}

/* ===== Footer ===== */
.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 16px;
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}
.remaining {
  white-space: nowrap;
}
.filters {
  display: flex;
  gap: 4px;
}
.filter-btn {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--text-secondary);
  background: none;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
  text-transform: capitalize;
}
.filter-btn:hover {
  border-color: var(--border);
}
.filter-btn.active {
  border-color: var(--accent);
  color: var(--text-primary);
}
.clear-btn {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--text-secondary);
  background: none;
  border: none;
  cursor: pointer;
  transition: color 0.2s;
  white-space: nowrap;
}
.clear-btn:hover {
  color: var(--accent);
  text-decoration: underline;
}

/* ===== Tag Editor Modal ===== */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.modal-content {
  background: var(--bg-card);
  border-radius: var(--radius);
  padding: 24px;
  min-width: 300px;
  max-width: 90vw;
  box-shadow: var(--shadow);
}
.modal-content h3 {
  margin: 0 0 16px;
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 500;
}
.tag-editor-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}
.tag-editor-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  font-size: 13px;
  background: var(--bg-tag);
  border-radius: 12px;
  color: var(--text-primary);
}
.tag-editor-item.preset {
  opacity: 0.7;
}
.tag-editor-item .remove-tag {
  cursor: pointer;
  color: var(--delete);
  font-size: 16px;
  line-height: 1;
  background: none;
  border: none;
  padding: 0;
}
.tag-editor-add {
  display: flex;
  gap: 8px;
}
.tag-editor-add input {
  flex: 1;
  padding: 8px 12px;
  font-size: 14px;
  color: var(--text-primary);
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  outline: none;
}
.tag-editor-add input:focus {
  border-color: var(--border-focus);
}
.modal-close {
  margin-top: 16px;
  padding: 6px 20px;
  font-size: 14px;
  color: #fff;
  background: var(--accent);
  border: none;
  border-radius: var(--radius-xs);
  cursor: pointer;
}
```

- [ ] **Step 3: Verify app still renders**

```bash
npx vite build
```

Expected: Build succeeds without errors.

- [ ] **Step 4: Commit**

```bash
git add src/index.css src/App.css
git commit -m "style: add CSS custom properties, dark theme, and all component styles"
```

---

### Task 6: ThemeToggle Component (TDD)

**Files:**
- Create: `src/components/ThemeToggle.jsx`
- Create: `src/components/ThemeToggle.test.jsx`

**Interfaces:**
- Consumes: `useTheme()` hook from Task 2
- Produces: `<ThemeToggle />` — clickable button cycling through light/dark/system

- [ ] **Step 1: Write test**

```javascript
// src/components/ThemeToggle.test.jsx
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
```

- [ ] **Step 2: Run — verify fail**

```bash
npx vitest run src/components/ThemeToggle.test.jsx
```

- [ ] **Step 3: Write implementation**

```javascript
// src/components/ThemeToggle.jsx
import { useTheme } from '../hooks/useTheme'

const LABELS = { light: '☀️ Light', dark: '🌙 Dark', system: '⚙️ System' }

export function ThemeToggle() {
  const { theme, cycleTheme } = useTheme()
  return (
    <button className="theme-toggle" onClick={cycleTheme} title={`Theme: ${theme}`}>
      {LABELS[theme]}
    </button>
  )
}
```

- [ ] **Step 4: Run — verify pass**

```bash
npx vitest run src/components/ThemeToggle.test.jsx
```

- [ ] **Step 5: Commit**

```bash
git add src/components/ThemeToggle.jsx src/components/ThemeToggle.test.jsx
git commit -m "feat: add ThemeToggle component (light/dark/system)"
```

---

### Task 7: SearchBar Component (TDD)

**Files:**
- Create: `src/components/SearchBar.jsx`
- Create: `src/components/SearchBar.test.jsx`

**Interfaces:**
- Consumes: `{ value: string, onChange: (value: string) => void }`
- Produces: `<SearchBar value={search} onChange={setSearch} />`

- [ ] **Step 1: Write test**

```javascript
// src/components/SearchBar.test.jsx
import { describe, it, expect } from 'vitest'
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
    const onChange = (v) => { value = v }
    render(<SearchBar value="" onChange={onChange} />)
    
    await user.type(screen.getByPlaceholderText(/search/i), 'hello')
    expect(value).toBe('hello')
  })

  it('displays current value', () => {
    render(<SearchBar value="existing" onChange={() => {}} />)
    expect(screen.getByDisplayValue('existing')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run — verify fail**

- [ ] **Step 3: Write implementation**

```javascript
// src/components/SearchBar.jsx
export function SearchBar({ value, onChange }) {
  return (
    <div className="search-bar">
      <input
        type="text"
        className="search-input"
        placeholder="Search tasks... (use #tag to filter by tag)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
```

- [ ] **Step 4: Run — verify pass**

- [ ] **Step 5: Commit**

```bash
git add src/components/SearchBar.jsx src/components/SearchBar.test.jsx
git commit -m "feat: add SearchBar component"
```

---

### Task 8: TodoItem Component (TDD)

**Files:**
- Create: `src/components/TodoItem.jsx`
- Create: `src/components/TodoItem.test.jsx`

**Interfaces:**
- Consumes:
  ```js
  {
    todo: Todo,
    dispatch: (action) => void,
    isSelected: boolean,
    onToggleSelect: (id: number) => void,
    dragHandleProps: object,  // onDragStart, draggable, etc.
    isDragOver: boolean,
  }
  ```
- Produces: `<TodoItem ... />` — single task row with inline editing, tags, due date, drag handle, selection

- [ ] **Step 1: Write tests**

```javascript
// src/components/TodoItem.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoItem } from './TodoItem'

const baseTodo = {
  id: 1, text: 'Buy groceries', done: false, tags: ['work'],
  dueDate: null, order: 0, createdAt: 1000,
}

describe('TodoItem', () => {
  it('renders todo text', () => {
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
  })

  it('renders tags', () => {
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText('work')).toBeInTheDocument()
  })

  it('renders line-through when done', () => {
    const doneTodo = { ...baseTodo, done: true }
    render(<TodoItem todo={doneTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    const item = screen.getByText('Buy groceries').closest('.todo-item')
    expect(item).toHaveClass('done')
  })

  it('dispatches TOGGLE_TODO on checkbox click', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    
    // Click the done toggle (the custom checkbox)
    const checkboxes = screen.getAllByRole('checkbox')
    const doneToggle = checkboxes.find(cb => cb.closest('.todo-check'))
    await user.click(doneToggle)
    expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_TODO', payload: { id: 1 } })
  })

  it('dispatches DELETE_TODO on delete button click', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    
    await user.click(screen.getByTitle('Delete'))
    expect(dispatch).toHaveBeenCalledWith({ type: 'DELETE_TODO', payload: { id: 1 } })
  })

  it('enters edit mode on double-click and saves on Enter', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    
    await user.dblClick(screen.getByText('Buy groceries'))
    const input = screen.getByDisplayValue('Buy groceries')
    expect(input).toBeInTheDocument()
    
    await user.clear(input)
    await user.type(input, 'Updated text')
    await user.keyboard('{Enter}')
    
    expect(dispatch).toHaveBeenCalledWith({
      type: 'EDIT_TODO', payload: { id: 1, text: 'Updated text' }
    })
  })

  it('cancels edit on Escape', async () => {
    const user = userEvent.setup()
    const dispatch = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={dispatch} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    
    await user.dblClick(screen.getByText('Buy groceries'))
    await user.keyboard('{Escape}')
    
    expect(screen.getByText('Buy groceries')).toBeInTheDocument()
    expect(dispatch).not.toHaveBeenCalled()
  })

  it('shows overdue badge when due date is past', () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    const overdue = { ...baseTodo, dueDate: yesterday }
    render(<TodoItem todo={overdue} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={vi.fn()} dragHandleProps={{}} isDragOver={false} />)
    expect(screen.getByText(/overdue/i)).toBeInTheDocument()
  })

  it('calls onToggleSelect when selection checkbox clicked', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<TodoItem todo={baseTodo} dispatch={vi.fn()} isSelected={false}
      onToggleSelect={onToggle} dragHandleProps={{}} isDragOver={false} />)
    
    // Click the selection checkbox
    const checkboxes = screen.getAllByRole('checkbox')
    const selCheckbox = checkboxes.find(cb => cb.classList.contains('select-checkbox'))
    await user.click(selCheckbox)
    expect(onToggle).toHaveBeenCalledWith(1)
  })
})
```

- [ ] **Step 2: Run — verify fail**

- [ ] **Step 3: Write implementation**

```javascript
// src/components/TodoItem.jsx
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
    setEditText(todo.text)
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
      {/* Drag handle */}
      <span className="drag-handle" {...dragHandleProps}>⠿</span>

      {/* Selection checkbox */}
      <input
        type="checkbox"
        className="select-checkbox"
        checked={isSelected}
        onChange={() => onToggleSelect(todo.id)}
        title="Select for batch actions"
      />

      {/* Done toggle */}
      <label className="todo-check">
        <input
          type="checkbox"
          checked={todo.done}
          onChange={() => dispatch({ type: 'TOGGLE_TODO', payload: { id: todo.id } })}
        />
        <span className="checkmark" />
      </label>

      {/* Text or edit input */}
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

      {/* Due date badge */}
      {dueInfo && !todo.done && (
        <span className={`due-date ${dueInfo.className}`} title="Due date">
          {dueInfo.text}
        </span>
      )}
      {dueInfo && todo.done && (
        <span className="due-date" style={{ opacity: 0.5 }}>{dueInfo.text.replace('⚠ ', '')}</span>
      )}

      {/* Delete button */}
      <button className="delete-btn" onClick={() => dispatch({ type: 'DELETE_TODO', payload: { id: todo.id } })} title="Delete">
        ×
      </button>
    </li>
  )
}
```

- [ ] **Step 4: Run — verify pass**

- [ ] **Step 5: Commit**

```bash
git add src/components/TodoItem.jsx src/components/TodoItem.test.jsx
git commit -m "feat: add TodoItem component (edit, tags, due date, drag handle)"
```

---

### Task 9: TodoList Component with Drag-and-Drop (TDD)

**Files:**
- Create: `src/components/TodoList.jsx`
- Create: `src/components/TodoList.test.jsx`

**Interfaces:**
- Consumes:
  ```js
  {
    todos: Todo[],
    dispatch: (action) => void,
    selectedIds: Set<number>,
    onToggleSelect: (id: number) => void,
    reorderEnabled: boolean,  // false when search/filter is active
  }
  ```
- Produces: `<TodoList ... />` — renders list with HTML5 DnD reorder (disabled when filtered)

- [ ] **Step 1: Write tests**

```javascript
// src/components/TodoList.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TodoList } from './TodoList'

const sampleTodos = [
  { id: 1, text: 'Task A', done: false, tags: [], dueDate: null, order: 0, createdAt: 1000 },
  { id: 2, text: 'Task B', done: false, tags: [], dueDate: null, order: 1, createdAt: 1001 },
]

describe('TodoList', () => {
  it('renders all todos', () => {
    render(<TodoList todos={sampleTodos} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={true} />)
    expect(screen.getByText('Task A')).toBeInTheDocument()
    expect(screen.getByText('Task B')).toBeInTheDocument()
  })

  it('shows empty message when no todos', () => {
    render(<TodoList todos={[]} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={true} />)
    expect(screen.getByText(/nothing/i)).toBeInTheDocument()
  })

  it('disables drag when reorderEnabled is false', () => {
    render(<TodoList todos={sampleTodos} dispatch={vi.fn()} selectedIds={new Set()} onToggleSelect={vi.fn()} reorderEnabled={false} />)
    const handles = screen.getAllByText('⠿')
    handles.forEach(h => expect(h).not.toHaveAttribute('draggable'))
  })
})
```

- [ ] **Step 2: Run — verify fail**

- [ ] **Step 3: Write implementation**

```javascript
// src/components/TodoList.jsx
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
    // Slight delay so the drag image doesn't show the item as-is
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
          dragHandleProps={{
            draggable: reorderEnabled,
            onDragStart: (e) => handleDragStart(e, index),
            onDragOver: (e) => handleDragOver(e, index),
            onDragEnd: handleDragEnd,
            onDragLeave: () => setDragOverIndex(null),
          }}
          isDragOver={dragOverIndex === index && dragIndex !== index}
        />
      ))}
    </ul>
  )
}
```

- [ ] **Step 4: Run — verify pass**

- [ ] **Step 5: Commit**

```bash
git add src/components/TodoList.jsx src/components/TodoList.test.jsx
git commit -m "feat: add TodoList component with HTML5 drag-and-drop"
```

---

### Task 10: TodoInput + BatchActions + TodoFooter + TagEditor Components (TDD)

**Files:**
- Create: `src/components/TodoInput.jsx`
- Create: `src/components/TodoInput.test.jsx`
- Create: `src/components/BatchActions.jsx`
- Create: `src/components/BatchActions.test.jsx`
- Create: `src/components/TodoFooter.jsx`
- Create: `src/components/TodoFooter.test.jsx`
- Create: `src/components/TagEditor.jsx`
- Create: `src/components/TagEditor.test.jsx`

**Interfaces:**
- `TodoInput`: `{ allTags: string[], onAdd: (text, tags, dueDate) => void }`
- `BatchActions`: `{ selectedCount: number, totalCount: number, allSelected: boolean, onSelectAll: () => void, onClearSelection: () => void, onBatchToggle: (done: boolean) => void, onBatchDelete: () => void }`
- `TodoFooter`: `{ remaining: number, filter: string, onFilterChange: (f: string) => void, hasCompleted: boolean, onClearDone: () => void }`
- `TagEditor`: `{ isOpen: boolean, onClose: () => void }` — uses `useTags()` internally

- [ ] **Step 1: Write TodoInput test**

```javascript
// src/components/TodoInput.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TodoInput } from './TodoInput'

describe('TodoInput', () => {
  it('calls onAdd with text, tags, and dueDate on submit', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<TodoInput allTags={['work', 'personal']} onAdd={onAdd} />)

    await user.type(screen.getByPlaceholderText(/needs to be done/i), 'New task')
    await user.click(screen.getByText('work'))
    await user.click(screen.getByRole('button', { name: '+' }))

    expect(onAdd).toHaveBeenCalledWith('New task', ['work'], null)
  })

  it('does not call onAdd for empty text', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    render(<TodoInput allTags={['work']} onAdd={onAdd} />)

    await user.click(screen.getByRole('button', { name: '+' }))
    expect(onAdd).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Write BatchActions test**

```javascript
// src/components/BatchActions.test.jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BatchActions } from './BatchActions'

describe('BatchActions', () => {
  it('shows selected count', () => {
    render(<BatchActions selectedCount={3} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={vi.fn()} />)
    expect(screen.getByText(/3.*selected/i)).toBeInTheDocument()
  })

  it('hides when no items', () => {
    const { container } = render(<BatchActions selectedCount={0} totalCount={0} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('calls onBatchDelete on delete button click', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()
    render(<BatchActions selectedCount={2} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={vi.fn()} onBatchDelete={onDelete} />)
    
    await user.click(screen.getByText(/delete selected/i))
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('calls onBatchToggle with true on "mark done" click', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()
    render(<BatchActions selectedCount={2} totalCount={5} allSelected={false}
      onSelectAll={vi.fn()} onClearSelection={vi.fn()}
      onBatchToggle={onToggle} onBatchDelete={vi.fn()} />)
    
    await user.click(screen.getByText(/mark done/i))
    expect(onToggle).toHaveBeenCalledWith(true)
  })
})
```

- [ ] **Step 3: Write TodoFooter test**

```javascript
// src/components/TodoFooter.test.jsx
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
```

- [ ] **Step 4: Write TagEditor test**

```javascript
// src/components/TagEditor.test.jsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TagEditor } from './TagEditor'

describe('TagEditor', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders nothing when closed', () => {
    const { container } = render(<TagEditor isOpen={false} onClose={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders preset and custom tags when open', () => {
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
```

- [ ] **Step 5: Run all — verify fail**

```bash
npx vitest run src/components/TodoInput.test.jsx src/components/BatchActions.test.jsx src/components/TodoFooter.test.jsx src/components/TagEditor.test.jsx
```

- [ ] **Step 6: Write all implementations**

```javascript
// src/components/TodoInput.jsx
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
        <input
          type="text"
          className="add-input"
          placeholder="What needs to be done?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <button type="submit" className="add-btn">+</button>
      </div>
      <div className="add-meta">
        <input
          type="date"
          className="add-date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <div className="tag-select">
          {allTags.map(tag => (
            <span
              key={tag}
              className={`tag-chip ${selectedTags.includes(tag) ? 'selected' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </form>
  )
}
```

```javascript
// src/components/BatchActions.jsx
export function BatchActions({
  selectedCount, totalCount, allSelected,
  onSelectAll, onClearSelection, onBatchToggle, onBatchDelete,
}) {
  if (totalCount === 0) return null

  return (
    <div className="batch-bar">
      <label className="select-all-label">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={() => allSelected ? onClearSelection() : onSelectAll()}
        />
        {selectedCount > 0 ? `${selectedCount} selected` : 'Select all'}
      </label>
      {selectedCount > 0 && (
        <>
          <button className="batch-btn" onClick={() => onBatchToggle(true)}>Mark done</button>
          <button className="batch-btn" onClick={() => onBatchToggle(false)}>Mark active</button>
          <button className="batch-btn danger" onClick={onBatchDelete}>Delete selected</button>
          <button className="batch-btn" onClick={onClearSelection}>Clear</button>
        </>
      )}
    </div>
  )
}
```

```javascript
// src/components/TodoFooter.jsx
export function TodoFooter({ remaining, filter, onFilterChange, hasCompleted, onClearDone }) {
  return (
    <div className="footer">
      <span className="remaining">{remaining} item{remaining !== 1 ? 's' : ''} left</span>
      <div className="filters">
        {['all', 'active', 'done'].map(f => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => onFilterChange(f)}
          >
            {f}
          </button>
        ))}
      </div>
      {hasCompleted && (
        <button className="clear-btn" onClick={onClearDone}>
          Clear completed
        </button>
      )}
    </div>
  )
}
```

```javascript
// src/components/TagEditor.jsx
import { useState } from 'react'
import { useTags } from '../hooks/useTags'

export function TagEditor({ isOpen, onClose }) {
  const { allTags, customTags, addCustomTag, removeCustomTag } = useTags()
  const [input, setInput] = useState('')

  const handleAdd = () => {
    if (addCustomTag(input)) {
      setInput('')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAdd()
    }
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
                <button className="remove-tag" onClick={() => removeCustomTag(tag)} title="Remove tag">×</button>
              )}
            </span>
          ))}
        </div>
        <div className="tag-editor-add">
          <input
            type="text"
            placeholder="New tag name"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button className="batch-btn" onClick={handleAdd}>Add</button>
        </div>
        <button className="modal-close" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 7: Run — verify pass**

```bash
npx vitest run src/components/TodoInput.test.jsx src/components/BatchActions.test.jsx src/components/TodoFooter.test.jsx src/components/TagEditor.test.jsx
```

- [ ] **Step 8: Commit**

```bash
git add src/components/TodoInput.jsx src/components/TodoInput.test.jsx src/components/BatchActions.jsx src/components/BatchActions.test.jsx src/components/TodoFooter.jsx src/components/TodoFooter.test.jsx src/components/TagEditor.jsx src/components/TagEditor.test.jsx
git commit -m "feat: add TodoInput, BatchActions, TodoFooter, TagEditor components"
```

---

### Task 11: App Integration — Wire Everything Together

**Files:**
- Modify: `src/App.jsx` (complete rewrite using hooks + components)
- Modify: `src/App.css` (no changes needed — already written in Task 5)

**Interfaces:**
- Consumes: All hooks (`useTodos`, `useTheme`, `useTags`) and all components
- Produces: Working app with all 7 features integrated

- [ ] **Step 1: Verify existing tests still pass as-is**

```bash
npx vitest run
```

- [ ] **Step 2: Rewrite App.jsx**

```javascript
// src/App.jsx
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
  const { allTags } = useTags()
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

    // Sort by order (for drag-and-drop)
    result.sort((a, b) => a.order - b.order)
    return result
  }, [todos, search, filter])

  const remaining = useMemo(() => todos.filter(t => !t.done).length, [todos])
  const hasCompleted = useMemo(() => todos.some(t => t.done), [todos])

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

      <TagEditor isOpen={tagEditorOpen} onClose={() => setTagEditorOpen(false)} />
    </div>
  )
}

export default App
```

- [ ] **Step 3: Build the app to verify no errors**

```bash
npx vite build
```

Expected: Build succeeds.

- [ ] **Step 4: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/App.jsx
git commit -m "feat: integrate all components into App with search, batch, DnD, tags, theme"
```

---

### Task 12: Final Verification

**Files:** None (verification only)

- [ ] **Step 1: Run full test suite**

```bash
npx vitest run
```

Expected: All tests pass, zero failures.

- [ ] **Step 2: Production build**

```bash
npx vite build
```

Expected: Build succeeds, output in `dist/`.

- [ ] **Step 3: Verify all 7 features manually**

Start dev server (`npx vite`) and check:
1. ✅ **Dark mode**: Click theme toggle → light/dark/system cycles, colors update
2. ✅ **Search**: Type in search bar → tasks filter in real-time, #tag syntax works
3. ✅ **Tags**: Select tags when adding, see them on tasks, manage custom tags
4. ✅ **Due dates**: Add task with date, verify color coding (overdue/today/tomorrow)
5. ✅ **Edit**: Double-click task text, edit, Enter saves / Escape cancels
6. ✅ **Drag-and-drop**: Drag handle reorders tasks
7. ✅ **Batch**: Select checkbox, batch mark done/delete

- [ ] **Step 4: Run linter**

```bash
npx eslint src/
```

Expected: No errors.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: final verification — all tests pass, build succeeds"
```
