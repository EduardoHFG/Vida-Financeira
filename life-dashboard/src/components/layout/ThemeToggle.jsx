import { useThemeStore } from '../../store/useThemeStore'

/**
 * Botão de alternância entre modo claro e escuro.
 * A troca é instantânea: a store atualiza o estado e a classe "dark" do <html>.
 */
export default function ThemeToggle() {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isDark = theme === 'dark'

  return (
    <button
      onClick={toggleTheme}
      className="btn-ghost flex w-full items-center gap-2"
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
    >
      <span aria-hidden>{isDark ? '☀️' : '🌙'}</span>
      <span>{isDark ? 'Modo claro' : 'Modo escuro'}</span>
    </button>
  )
}
