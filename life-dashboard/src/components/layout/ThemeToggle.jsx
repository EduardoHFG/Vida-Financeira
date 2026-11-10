import { Moon, Sun } from 'lucide-react'
import { useThemeStore } from '../../store/useThemeStore'

/**
 * Botão de tema claro/escuro.
 * Durante a troca, a classe "theme-switching" no <html> faz as cores mudarem com transição
 * (desligada para quem prefere menos movimento).
 */
export default function ThemeToggle({ className = '', tooltip = false }) {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isDark = theme === 'dark'
  const label = isDark ? 'Ativar tema claro' : 'Ativar tema escuro'

  const handleClick = () => {
    const root = document.documentElement
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('theme-switching')
      setTimeout(() => root.classList.remove('theme-switching'), 400)
    }
    toggleTheme()
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark ? '#e9e8e4' : '#000000')
  }

  return (
    <button onClick={handleClick} className={`group relative icon-btn ${className}`} aria-label={label}>
      {isDark ? <Sun size={22} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={22} strokeWidth={1.75} aria-hidden="true" />}
      {tooltip && (
        <span className="nav-tip right-full mr-3" aria-hidden="true">
          {label}
        </span>
      )}
    </button>
  )
}
