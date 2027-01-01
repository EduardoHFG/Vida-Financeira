import { ChevronRight, LayoutGrid } from 'lucide-react'
import { useState } from 'react'
import { NAV_ITEMS } from '../../constants'
import { linkTo } from '../../lib/navigation'
import Modal from '../ui/Modal'
import SlidingPill from '../ui/SlidingPill'
import { CountBadge, NAV_ICONS } from './AppHeader'
import ThemeToggle from './ThemeToggle'

const TABS = NAV_ITEMS.filter((item) => item.tab)
const MORE = NAV_ITEMS.filter((item) => !item.tab)

/** Um botão da barra: ícone com o nome embaixo. */
function TabButton({ active, icon: Icon, label }) {
  return (
    <span className="relative flex flex-col items-center justify-center gap-1">
      <span data-active={active} className={`relative z-[1] grid h-8 w-14 max-w-full place-items-center rounded-full transition duration-200 ease-soft ${active ? 'text-canvas' : ''}`}>
        <Icon size={20} strokeWidth={active ? 2 : 1.75} aria-hidden="true" />
      </span>
      <span className="text-[11px] font-medium leading-none">{label}</span>
    </span>
  )
}

/**
 * Barra de abas na parte de baixo do celular e do tablet (some no computador).
 * Quatro abas principais e "Mais", que abre as outras numa janela que sobe de baixo.
 */
export default function TabBar({ page, alertCount }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const inMore = MORE.some((item) => item.id === page)

  return (
    <>
      <nav
        aria-label="Abas"
        className="nav-pill fixed bottom-[calc(.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 p-1.5 lg:hidden"
      >
        <ul className="relative grid grid-cols-5">
          <SlidingPill as="li" target="[data-active=true]" className="bg-ink" />
          {TABS.map((item) => {
            const active = page === item.id
            return (
              <li key={item.id}>
                <a
                  {...linkTo(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`block rounded-[26px] py-2 transition active:scale-95 ${active ? 'text-ink' : 'text-muted'}`}
                >
                  <TabButton active={active} icon={NAV_ICONS[item.id]} label={item.short} />
                </a>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={`block w-full rounded-[26px] py-2 transition active:scale-95 ${inMore ? 'text-ink' : 'text-muted'}`}
            >
              <TabButton active={inMore} icon={LayoutGrid} label="Mais" />
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <Modal title="Mais opções" onClose={() => setMoreOpen(false)}>
          <ul className="-mx-2 space-y-1">
            {MORE.map((item) => {
              const Icon = NAV_ICONS[item.id]
              const active = page === item.id
              return (
                <li key={item.id}>
                  <a
                    {...linkTo(item.id, () => setMoreOpen(false))}
                    aria-current={active ? 'page' : undefined}
                    className={`list-row flex items-center gap-3 p-3 ${active ? 'bg-ink/10' : ''}`}
                  >
                    <span className="icon-badge">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold">{item.label}</span>
                      <span className="block text-sm text-muted">{item.description}</span>
                    </span>
                    {item.id === 'alertas' && <CountBadge count={alertCount} />}
                    <ChevronRight size={18} className="text-muted" aria-hidden="true" />
                  </a>
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
            <span className="text-base font-medium">Tema</span>
            <ThemeToggle />
          </div>
        </Modal>
      )}
    </>
  )
}
