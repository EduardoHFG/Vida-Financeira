import { ArrowLeftRight, Bell, CalendarDays, House, PiggyBank, Target, UserRound, Wallet } from 'lucide-react'
import { NAV_ITEMS } from '../../constants'
import ThemeToggle from './ThemeToggle'

const ICONS = {
  hoje: House,
  agenda: CalendarDays,
  financas: Wallet,
  contas: ArrowLeftRight,
  guardado: PiggyBank,
  planejamento: Target,
  alertas: Bell,
  conta: UserRound,
}

/**
 * Navegação flutuante só com ícones, como no site de referência.
 * - computador: pílula vertical na borda direita, com dica (tooltip) ao passar o mouse ou focar;
 * - celular: pílula horizontal fixa na parte de baixo.
 * Cada item é um link para a seção (rolagem suave pelo CSS) e tem aria-label.
 */
export default function FloatingNav({ active, onNavigate, alertCount = 0 }) {
  return (
    <nav
      aria-label="Seções"
      className="nav-pill fixed bottom-[calc(.75rem+env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 p-1.5 md:bottom-auto md:left-auto md:right-5 md:top-1/2 md:-translate-y-1/2 md:translate-x-0 md:flex-col md:p-2"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = ICONS[item.id]
        const isActive = active === item.id
        const badge = item.id === 'alertas' && alertCount > 0
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={() => onNavigate(item.id)}
            aria-label={badge ? `${item.label}: ${alertCount} ativo(s)` : item.label}
            aria-current={isActive ? 'location' : undefined}
            className={`group relative h-12 w-12 place-items-center rounded-full transition duration-200 ease-soft active:scale-95 md:h-14 md:w-14 ${
              item.desktopOnly ? 'hidden md:grid' : 'grid'
            } ${isActive ? 'bg-ink/10 text-ink' : 'text-muted hover:bg-ink/[.06] hover:text-ink'}`}
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
            {badge && (
              <span className="tabular absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent" aria-hidden="true">
                {alertCount}
              </span>
            )}
            <span className="nav-tip right-full mr-3 hidden md:block" aria-hidden="true">
              {item.label}
            </span>
          </a>
        )
      })}
      <span className="my-1 hidden h-px w-8 bg-ink/10 md:block" aria-hidden="true" />
      <ThemeToggle tooltip className="hidden md:grid md:h-14 md:w-14" />
    </nav>
  )
}
