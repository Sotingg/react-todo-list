# React Todo List 增强设计文档

**日期**: 2026-06-19
**基准**: 现有 `react-todo-list` 项目（React 19 + Vite）
**目标**: 在现有基础上新增 7 项功能

---

## 一、概述

基于已有的 React 19 + Vite 待办清单应用，通过组件拆分 + useReducer 架构，逐步添加：任务编辑、截止日期、拖拽排序、分类标签、搜索、批量操作、深色模式。保持零外部依赖（拖拽使用原生 HTML5 DnD API），自定义 hook 封装状态逻辑，组件独立可测。

---

## 二、架构

### 2.1 文件结构

```
src/
├── App.jsx                 # 顶层组合，组装所有组件
├── App.css                 # 全部样式 + CSS 自定义属性（主题变量）
├── index.css               # reset（保持不变）
├── main.jsx                # 入口（保持不变）
├── hooks/
│   ├── useTodos.js         # useReducer + localStorage + 所有任务操作
│   ├── useTheme.js         # 主题三模式 + CSS 类切换
│   └── useTags.js          # 预设/自定义标签管理 + localStorage
└── components/
    ├── ThemeToggle.jsx     # 三模式主题切换按钮
    ├── SearchBar.jsx       # 搜索输入框
    ├── TodoInput.jsx       # 添加表单（文本 + 标签选择 + 截止日期）
    ├── BatchActions.jsx    # 全选 / 批量删除 / 批量标记完成
    ├── TodoList.jsx        # 任务列表容器 + HTML5 DnD 编排
    ├── TodoItem.jsx        # 单条任务（编辑、标签标牌、截止日期徽章）
    ├── TodoFooter.jsx      # 剩余计数 + 筛选器 + 清除已完成
    └── TagEditor.jsx       # 自定义标签管理弹窗
```

### 2.2 组件树

```
App
├── ThemeToggle          → useTheme
├── SearchBar            → searchText (useState in App)
├── TodoInput            → useTags (标签列表), dispatch(add)
├── BatchActions         → dispatch(batchToggle, batchDelete), selectedIds
├── TodoList             → dispatch(edit/toggle/delete/reorder)
│   └── TodoItem[]       → 行内编辑状态 (useState per item)
├── TodoFooter           → filter (useState in App), dispatch(clearDone)
└── TagEditor            → useTags (增删自定义标签)
```

### 2.3 数据模型

```typescript
interface Todo {
  id: number;            // Date.now()
  text: string;          // 任务文本
  done: boolean;         // 完成状态
  tags: string[];        // 标签数组，如 ['work', 'personal']
  dueDate: string | null; // ISO 日期字符串，如 '2026-06-20'，或 null
  order: number;         // 排序序号，拖拽后更新
  createdAt: number;     // 创建时间戳
}
```

---

## 三、状态管理

### 3.1 useTodos — 核心 Reducer

```javascript
const [state, dispatch] = useReducer(todoReducer, initialTodos)

// Actions:
ADD_TODO      { text, tags, dueDate }
EDIT_TODO     { id, text }
TOGGLE_TODO   { id }
DELETE_TODO   { id }
CLEAR_DONE    (无 payload)
REORDER       { fromIndex, toIndex }
BATCH_TOGGLE  { ids: number[], done: boolean }
BATCH_DELETE  { ids: number[] }
```

- `initialTodos` 从 `localStorage('todos')` 读取
- 每次 dispatch 后通过 `useEffect` 自动同步到 localStorage
- Reducer 是纯函数，易于单元测试

### 3.2 useTheme — 三模式主题

```javascript
const [theme, setTheme] = useState('system')
// 'light' | 'dark' | 'system'
```

- 模式为 `'system'` 时监听 `matchMedia('(prefers-color-scheme: dark)')`
- 在 `<html>` 上设置 `data-theme` 属性（实际值 `'light'` 或 `'dark'`）
- 所有颜色通过 CSS 自定义属性定义在 `[data-theme]` 下
- 偏好存入 `localStorage('theme')`

### 3.3 useTags — 标签管理

```javascript
const { allTags, addCustomTag, removeCustomTag } = useTags()
```

- 预设标签硬编码：`['work', 'personal', 'study', 'health', 'shopping']`
- 自定义标签存入 `localStorage('customTags')`
- `allTags` = 预设 ∪ 自定义（去重）

### 3.4 数据流

- 搜索和筛选在渲染层合并，不进入 reducer：`todos → 搜索 → 筛选 → 按 order 排序`
- 搜索状态和筛选状态保留在 App 中（`useState`），通过 props 传递给子组件
- 主题状态通过 useTheme hook 在各组件中按需调用

---

## 四、功能设计

### 4.1 任务编辑（A）

- **触发**: 双击 `TodoItem` 中的文本区域
- **进入编辑**: 文本变为 `<input>`，自动聚焦，光标置于末尾
- **保存**: 按 `Enter` 键或失焦时保存 → `dispatch(EDIT_TODO)`
- **取消**: 按 `Escape` 恢复原文本
- **空文本**: 不保存，恢复原值
- **编辑状态**: 每个 TodoItem 内部 `const [editing, setEditing] = useState(false)`

### 4.2 截止日期（B）

- **输入**: `TodoInput` 中提供 `<input type="date">`，可选
- **显示**: 任务行右侧显示日期徽章
  - 已过期（`< 今天`）→ 红色 ⚠️
  - 今天到期 → 橙色
  - 明天到期 → 黄色
  - 其他 → 灰色
  - 已完成任务即使过期也不显示警告色（已完成 = 无需提醒）
- **格式**: 显示为「6月20日」或「明天」等友好格式

### 4.3 拖拽排序（C）

- **实现**: 原生 HTML5 Drag and Drop API，零依赖
- **拖拽手柄**: 任务行左侧 ⠿ 图标（6个点），仅此区域可拖拽
- **视觉反馈**:
  - `dragstart`: 源项半透明（opacity: 0.4）
  - `dragover`: 目标位置显示蓝色插入指示线
  - `dragend`: 移除所有视觉效果，dispatch `REORDER`
- **限制**: 首次仅支持桌面端；移动端后续可加 touch 事件

### 4.4 分类标签（D）

- **添加任务时**: `TodoInput` 中显示标签选择器（下拉多选或横向标签按钮）
- **预设标签**: `work`, `personal`, `study`, `health`, `shopping`
- **自定义标签**: 通过 `TagEditor` 弹窗新增/删除
- **显示**: 任务行中标签以彩色小标牌显示在文本下方
- **过滤**: 搜索框输入 `#work` 可筛选特定标签

### 4.5 搜索（E）

- **位置**: 顶部搜索栏
- **行为**: 实时过滤（不区分大小写）
- **范围**: 搜索任务文本
- **语法糖**: 输入 `#标签名` 可筛选特定标签（如 `#work`）
- **空结果**: 显示「没有找到匹配的任务」
- **实现**: `const filtered = todos.filter(t => t.text.toLowerCase().includes(search.toLowerCase()))`

### 4.6 批量操作（F）

- **进入条件**: 始终在列表上方显示批量操作栏（当有任务时）
- **复选框**: 每个任务行左侧显示复选框（独立于完成状态）
- **功能**:
  - 全选 / 取消全选
  - 批量标记完成（已选中的全部切换为已完成）
  - 批量删除（确认后删除已选中项）
- **状态**: App 中 `const [selectedIds, setSelectedIds] = useState(new Set())`
- **退出**: 清空选中即退出批量模式

### 4.7 深色模式（G）

- **三种模式**: 亮色 / 暗色 / 跟随系统
- **切换 UI**: `ThemeToggle` 组件，显示当前模式图标（☀️ / 🌙 / ⚙️），点击切换
- **实现机制**: `<html data-theme="light|dark">` + CSS 自定义属性
- **持久化**: 用户选择存入 localStorage
- **跟随系统**: 监听 `prefers-color-scheme` 变化实时更新

---

## 五、边界情况

1. **localStorage 不可用**: try/catch 包裹读写，降级为内存存储，不影响使用
2. **localStorage 数据损坏**: JSON.parse 失败时回退为空数组 `[]`
3. **空标签任务**: 标签字段为空数组，不显示标签徽章
4. **全部标记完成**: 筛选到 `active` 时列表为空，显示「没有待办任务」
5. **搜索 + 筛选组合**: 先搜索再筛选，无结果时提示
6. **拖拽时编辑**: 拖拽期间禁止编辑操作
7. **批量删除确认**: 删除前无二次确认（使用明显的视觉警告 + hover 确认）
8. **日期为过去的已完成任务**: 不显示红色过期标记

---

## 六、测试策略

- **useTodos reducer**: 纯函数单元测试 — 每个 action 的输入/输出
- **useTheme hook**: 测试模式切换和 localStorage 同步
- **useTags hook**: 测试预设 + 自定义标签的合并逻辑
- **TodoItem**: 测试编辑/保存/取消的交互状态
- **集成测试**: 完整流程 — 添加 → 编辑 → 标记 → 筛选 → 删除
- **主题**: 验证 CSS 变量在切换时正确应用
