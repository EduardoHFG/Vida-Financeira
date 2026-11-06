import { NAV_ITEMS } from '../../constants'
import ThemeToggle from './ThemeToggle'

/**
 * Menu lateral (vira barra horizontal no mobile).
 *
 * Props:
 * - active:   id da seção atualmente exibida
 * - onChange: função chamada com o id da seção clicada
 *
 * É um componente "burro" (presentational): não sabe nada sobre os dados,
 * apenas recebe props e dispara eventos. Isso o torna fácil de reutilizar e testar.
 */
export default function Sidebar({ active, onChange }) {
  return (
    <aside
      className="border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900
                 md:fixed md:inset-y-0 md:left-0 md:w-60 md:border-b-0 md:border-r"
    >
      <h1 className="mb-4 text-lg font-bold md:mb-8">📊 Minha Vida</h1>

      <nav className="flex gap-2 md:flex-col" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === active
          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition
                ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="mt-4 md:absolute md:bottom-4 md:left-4 md:right-4 md:mt-0">
        <ThemeToggle />
      </div>
    </aside>
  )
}
