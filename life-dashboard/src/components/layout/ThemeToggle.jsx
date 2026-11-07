import { useThemeStore } from '../../store/useThemeStore'

/**
 * Botão de alternância entre modo claro e escuro.
 * A troca é instantânea: a store atualiza o estado e a classe "dark" do <html>.
 *
 * Props:
 * - iconOnly: mostra só o ícone (usado na barra do celular)
 */
export default function ThemeToggle({ iconOnly = false }) {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isDark = theme === 'dark'
  const label = isDark ? 'Ativar modo claro' : 'Ativar modo escuro'

  if (iconOnly) {
    return (
      <button onClick={toggleTheme} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800" aria-label={label}>
        <span aria-hidden>{isDark ? '☀️' : '🌙'}</span>
      </button>
    )
  }

  return (
    <button
      onClick={toggleTheme}
      className="flex w-full items-center justify-between rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      aria-label={label}
    >
      <span>{isDark ? 'Modo escuro' : 'Modo claro'}</span>
      <span className={`relative h-6 w-11 rounded-full transition ${isDark ? 'bg-indigo-600' : 'bg-slate-300'}`} aria-hidden>
        <span className={`absolute top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] shadow transition-all ${isDark ? 'left-[22px]' : 'left-0.5'}`}>
          {isDark ? '🌙' : '☀️'}
        </span>
      </span>
    </button>
  )
}
