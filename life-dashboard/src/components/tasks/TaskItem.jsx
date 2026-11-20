import { m } from 'motion/react'
import { Flame, Pencil, Repeat, Trash2 } from 'lucide-react'
import { PRIORITIES } from '../../constants'
import { formatDateBR } from '../../utils/dates'
import { describeSchedule, getRecurrence, getStartISO } from '../../utils/habits'
import Checkbox from '../ui/Checkbox'
import { itemMotion } from '../ui/motion'

/**
 * Uma linha da lista de tarefas (entra e sai com animação).
 *
 * Props:
 * - task:     objeto da tarefa
 * - day:      dia que está aberto na tela
 * - done:     está concluída nesse dia?
 * - locked:   hábito de um dia futuro (ainda não pode ser marcado)
 * - streak:   dias seguidos cumprindo o hábito (0 para tarefas de uma vez)
 * - onToggle(id), onEdit(task), onDelete(task)
 */
export default function TaskItem({ task, day, done, locked, streak, onToggle, onEdit, onDelete }) {
  const priority = PRIORITIES.find((p) => p.value === task.priority)
  const isHabit = getRecurrence(task) !== 'once'
  const carried = !isHabit && !done && getStartISO(task) < day

  return (
    <m.li {...itemMotion} className="list-row group flex items-center gap-2 py-1 pl-0.5 pr-1.5">
      <Checkbox checked={done} disabled={locked} onChange={() => onToggle(task.id)} label={`Concluir "${task.title}"`} title={locked ? 'Este dia ainda não chegou' : undefined} />

      <div className="min-w-0 flex-1 py-1.5">
        {/* O risco "corre" sobre o texto quando a tarefa é concluída (classe .strike). */}
        <span className="strike text-base font-medium" data-done={done}>
          {task.title}
        </span>
        {task.details && <p className="mt-0.5 text-sm font-medium text-ink/75">{task.details}</p>}
        {isHabit && (
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1">
              <Repeat size={14} aria-hidden="true" />
              {describeSchedule(task)}
            </span>
            {streak > 1 && (
              <span className="inline-flex items-center gap-1 font-medium text-warn">
                <Flame size={14} aria-hidden="true" />
                {streak} dias seguidos
              </span>
            )}
          </p>
        )}
        {carried && <p className="mt-0.5 text-sm font-medium text-warn">Pendente desde {formatDateBR(getStartISO(task))}</p>}
      </div>

      <span className="hidden text-sm text-muted sm:inline">{task.category}</span>
      <span className={`badge ${priority?.badge ?? ''}`}>{priority?.label}</span>

      <button onClick={() => onEdit(task)} className="edit-btn" aria-label={`Editar "${task.title}"`} title="Editar">
        <Pencil size={16} aria-hidden="true" />
      </button>
      <button
        onClick={() => onDelete(task)}
        className="delete-btn"
        aria-label={`Excluir "${task.title}"`}
        title={isHabit ? 'Excluir o hábito (apaga todo o histórico)' : 'Excluir'}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </m.li>
  )
}
