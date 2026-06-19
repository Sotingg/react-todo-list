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
