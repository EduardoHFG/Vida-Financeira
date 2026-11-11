import { ChevronRight } from 'lucide-react'
import { linkTo, scrollToSection } from '../../lib/navigation'
import { useProfileStore } from '../../store/useProfileStore'
import { useTaskStore } from '../../store/useTaskStore'
import { toISODate } from '../../utils/dates'
import { isTaskDone, tasksForDay } from '../../utils/habits'
import { ProfileAvatar } from '../ui/Avatar'
import ProgressRing from '../ui/ProgressRing'

/** Saudação conforme a hora do dia. */
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

/**
 * Topo da aba "Hoje": foto, saudação com a data e o progresso dos check-ins do dia.
 * No celular fica compacto (uma linha para a saudação, outra para o progresso).
 */
export default function Hero() {
  const name = useProfileStore((s) => s.name)
  const tasks = useTaskStore((s) => s.tasks)

  const today = toISODate(new Date())
  const dayTasks = tasksForDay(tasks, today, today)
  const done = dayTasks.filter((t) => isTaskDone(t, today)).length
  const firstName = name.trim().split(/\s+/)[0]
  const date = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  const summary =
    dayTasks.length === 0
      ? 'Nenhum check-in para hoje.'
      : done === dayTasks.length
        ? 'Tudo feito por hoje!'
        : `${done} de ${dayTasks.length} check-ins feitos`

  return (
    <header className="card flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center">
      <div className="enter flex min-w-0 items-center gap-4 sm:gap-6">
        <a {...linkTo('conta')} className="hidden shrink-0 rounded-full transition duration-200 ease-soft active:scale-95 sm:block" aria-label={name ? `Sua conta (${name})` : 'Sua conta: adicionar nome e foto'}>
          <ProfileAvatar className="h-24 w-24 text-4xl" />
        </a>
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted first-letter:uppercase sm:text-base">{date}</p>
          <h1 id="page-title" tabIndex={-1} className="mt-0.5 text-[28px] font-semibold leading-tight outline-none sm:text-[44px] sm:leading-none">
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
        </div>
      </div>

      <button
        type="button"
        onClick={() => scrollToSection('checkin')}
        className="enter tile flex items-center gap-3 rounded-3xl p-2.5 pr-4 text-left transition duration-200 ease-soft hover:bg-ink/10 active:scale-[.98] lg:ml-auto lg:min-w-72"
        style={{ '--i': 1 }}
      >
        <ProgressRing size={52} stroke={6} value={dayTasks.length ? done / dayTasks.length : 0} label={`${done} de ${dayTasks.length} check-ins concluídos hoje`}>
          {dayTasks.length ? `${Math.round((done / dayTasks.length) * 100)}%` : '–'}
        </ProgressRing>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{summary}</span>
          <span className="block text-sm text-muted">Abrir check-in</span>
        </span>
        <ChevronRight size={20} className="text-muted" aria-hidden="true" />
      </button>
    </header>
  )
}
