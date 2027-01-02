import { ArrowLeftRight, Bell, CalendarDays, CreditCard, House, PiggyBank, Smartphone, Target, UserRound, Wallet } from 'lucide-react'
import { NAV_ITEMS } from '../../constants'
import { linkTo } from '../../lib/navigation'
import { useProfileStore } from '../../store/useProfileStore'
import { ProfileAvatar } from '../ui/Avatar'
import SlidingPill from '../ui/SlidingPill'
import Brand from './Brand'
import ThemeToggle from './ThemeToggle'

/** Ícone de cada aba (também usado na barra de baixo do celular). */
export const NAV_ICONS = {
  hoje: House,
  agenda: CalendarDays,
  financas: Wallet,
  contas: ArrowLeftRight,
  cartoes: CreditCard,
  guardado: PiggyBank,
  planejamento: Target,
  alertas: Bell,
  conta: UserRound,
  aplicativo: Smartphone,
}

/** Bolinha com o número de avisos. */
export function CountBadge({ count, className = '' }) {
  if (count <= 0) return null
  return (
    <span key={count} className={`pop-in tabular grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent ${className}`} aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  )
}

/**
 * Barra do topo, fixa ao rolar.
 * - computador: marca, abas com nome e ícone, sino, tema e avatar;
 * - celular: só marca, sino e avatar (as abas ficam na barra de baixo).
 */
export default function AppHeader({ page, alertCount }) {
  const name = useProfileStore((s) => s.name)

  return (
    <header className="sticky top-0 z-30 px-3 pt-[calc(.5rem+env(safe-area-inset-top))] sm:px-6 lg:pt-4">
      <div className="nav-pill mx-auto flex h-14 max-w-6xl items-center gap-2 pl-2.5 pr-1.5 lg:h-16 lg:pl-3 lg:pr-2">
        <a {...linkTo('hoje')} className="shrink-0 rounded-full pr-2" aria-label="Vida Financeira: ir para Hoje">
          <Brand nameClassName="lg:hidden xl:inline" />
        </a>

        <nav aria-label="Abas" className="mx-auto hidden lg:block">
          <ul className="relative flex items-center gap-1">
            <SlidingPill as="li" target="[aria-current=page]" className="bg-ink" />
            {NAV_ITEMS.filter((item) => item.main).map((item) => {
              const Icon = NAV_ICONS[item.id]
              const active = page === item.id
              return (
                <li key={item.id}>
                  <a
                    {...linkTo(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative z-[1] flex h-11 items-center gap-2 rounded-full px-3.5 text-[15px] xl:px-2.5 font-medium transition duration-200 ease-soft active:scale-95 ${
                      active ? 'text-canvas' : 'text-ink/75 hover:bg-ink/10 hover:text-ink'
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.9} aria-hidden="true" className="hidden xl:block" />
                    {item.short}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
          <a
            {...linkTo('alertas')}
            className={`icon-btn relative ${page === 'alertas' ? 'bg-ink/10 text-ink' : ''}`}
            aria-current={page === 'alertas' ? 'page' : undefined}
            aria-label={alertCount > 0 ? `Alertas: ${alertCount} ativo(s)` : 'Alertas'}
          >
            <Bell size={22} strokeWidth={1.75} aria-hidden="true" />
            <CountBadge count={alertCount} className="absolute right-0.5 top-0.5" />
          </a>
          <a
            {...linkTo('aplicativo')}
            className={`icon-btn hidden lg:grid ${page === 'aplicativo' ? 'bg-ink/10 text-ink' : ''}`}
            aria-current={page === 'aplicativo' ? 'page' : undefined}
            aria-label="App para celular"
            title="App para celular"
          >
            <Smartphone size={22} strokeWidth={1.75} aria-hidden="true" />
          </a>
          <ThemeToggle className="hidden lg:grid" />
          <a
            {...linkTo('conta')}
            className={`ml-1 rounded-full p-0.5 transition duration-200 ease-soft active:scale-95 ${page === 'conta' ? 'ring-2 ring-ink' : 'hover:ring-2 hover:ring-ink/30'}`}
            aria-current={page === 'conta' ? 'page' : undefined}
            aria-label={name ? `Sua conta (${name})` : 'Sua conta'}
          >
            <ProfileAvatar className="h-10 w-10 text-base" />
          </a>
        </div>
      </div>
    </header>
  )
}
