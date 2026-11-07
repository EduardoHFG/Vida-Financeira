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
      className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl
                 dark:border-slate-800 dark:bg-slate-900/80
                 md:fixed md:inset-y-4 md:left-4 md:w-60 md:rounded-3xl md:border md:p-5 md:shadow-soft"
    >
      <div className="flex items-center justify-between md:block">
        <div className="flex items-center gap-3 md:mb-8">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/30">
            R$
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight tracking-tight">Vida Financeira</p>
            <p className="text-[11px] text-slate-400">Controle do seu dia a dia</p>
          </div>
        </div>
        <div className="md:hidden">
          <ThemeToggle iconOnly />
        </div>
      </div>

      <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1 md:mt-0 md:flex-col md:overflow-visible" aria-label="Navegação principal">
        <p className="mb-2 hidden px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 md:block">Menu</p>
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === active
          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition
                ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
            >
              <span aria-hidden className="text-base">{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="hidden md:absolute md:bottom-5 md:left-5 md:right-5 md:block">
        <ThemeToggle />
      </div>
    </aside>
  )
}
