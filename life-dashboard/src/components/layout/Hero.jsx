import { Bell } from 'lucide-react'
import { scrollToSection } from '../../lib/navigation'
import { useAuthStore } from '../../store/useAuthStore'
import { useProfileStore } from '../../store/useProfileStore'
import { useTaskStore } from '../../store/useTaskStore'
import { toISODate } from '../../utils/dates'
import { isTaskDone, tasksForDay } from '../../utils/habits'
import ProgressRing from '../ui/ProgressRing'
import ThemeToggle from './ThemeToggle'

/** Saudação conforme a hora do dia. */
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

/**
 * Topo da página, no estilo do cartão de apresentação do site de referência:
 * data no alto, avatar com a inicial ao lado da saudação e o resumo do dia com um anel de progresso.
 * Os elementos entram em cascata (classe .enter com --i).
 */
export default function Hero({ alertCount }) {
  const name = useProfileStore((s) => s.name)
  const user = useAuthStore((s) => s.user)
  const tasks = useTaskStore((s) => s.tasks)

  const today = toISODate(new Date())
  const dayTasks = tasksForDay(tasks, today, today)
  const done = dayTasks.filter((t) => isTaskDone(t, today)).length
  const firstName = name.trim().split(/\s+/)[0]
  const initial = (name.trim() || user?.email || '').charAt(0).toUpperCase()
  const date = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  const summary =
    dayTasks.length === 0
      ? 'Nenhum check-in para hoje. Que tal criar o primeiro hábito?'
      : done === dayTasks.length
        ? `Tudo feito: ${done} de ${dayTasks.length} check-ins concluídos hoje.`
        : `${done} de ${dayTasks.length} check-ins concluídos hoje.`

  return (
    <header className="card relative px-5 pb-8 pt-6 text-center sm:px-10 sm:pb-10 sm:pt-8">
      <div className="absolute right-3 top-3 flex items-center gap-1 sm:right-5 sm:top-5">
        <a href="#alertas" className="icon-btn relative md:hidden" aria-label={`Alertas: ${alertCount} ativo(s)`}>
          <Bell size={22} strokeWidth={1.75} aria-hidden="true" />
          {alertCount > 0 && (
            <span className="tabular absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent" aria-hidden="true">
              {alertCount}
            </span>
          )}
        </a>
        <ThemeToggle className="md:hidden" />
      </div>

      <p className="enter text-lg font-medium first-letter:uppercase" style={{ '--i': 0 }}>
        {date}
      </p>

      <div className="mt-7 flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-7 sm:text-left">
        <a
          href="#conta"
          className="enter grid h-24 w-24 shrink-0 place-items-center rounded-[28px] bg-ink/10 text-4xl font-semibold transition duration-200 ease-soft hover:bg-ink/15 sm:h-32 sm:w-32 sm:rounded-[36px] sm:text-5xl"
          style={{ '--i': 1, boxShadow: 'inset 0 0 24px var(--glow)' }}
          aria-label={name ? `Sua conta (${name})` : 'Sua conta: adicionar seu nome'}
        >
          <span aria-hidden="true">{initial || '?'}</span>
        </a>
        <div className="enter" style={{ '--i': 2 }}>
          <h1 className="text-[40px] font-semibold leading-none sm:text-[56px]">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-3 text-lg font-medium text-muted">Seu dia, suas contas e seus objetivos.</p>
        </div>
      </div>

      <div className="enter mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row" style={{ '--i': 3 }}>
        <ProgressRing value={dayTasks.length ? done / dayTasks.length : 0} label={`${done} de ${dayTasks.length} check-ins concluídos hoje`}>
          {dayTasks.length ? `${Math.round((done / dayTasks.length) * 100)}%` : '–'}
        </ProgressRing>
        <p className="max-w-xs text-base font-medium sm:text-left">{summary}</p>
        <button className="btn-outline" onClick={() => scrollToSection('checkin')}>
          Abrir check-in
        </button>
      </div>
    </header>
  )
}
