import { PRIORITIES } from '../../constants'
import { formatDateBR } from '../../utils/dates'
import { describeSchedule, getRecurrence, getStartISO } from '../../utils/habits'

/**
 * Uma linha da lista de tarefas.
 *
 * Props:
 * - task:     objeto da tarefa
 * - day:      dia que está aberto na tela
 * - done:     está concluída nesse dia?
 * - locked:   hábito de um dia futuro (ainda não pode ser marcado)
 * - streak:   dias seguidos cumprindo o hábito (0 para tarefas de uma vez)
 * - onToggle, onEdit, onDelete
 */
export default function TaskItem({ task, day, done, locked, streak, onToggle, onEdit, onDelete }) {
  const priority = PRIORITIES.find((p) => p.value === task.priority)
  const isHabit = getRecurrence(task) !== 'once'
  const carried = !isHabit && !done && getStartISO(task) < day

  return (
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <input
        type="checkbox"
        checked={done}
        disabled={locked}
        onChange={() => onToggle(task.id)}
        className="h-5 w-5 cursor-pointer rounded accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={`Concluir "${task.title}"`}
        title={locked ? 'Este dia ainda não chegou' : undefined}
      />

      <div className="min-w-0 flex-1">
        {/* line-through = texto riscado quando está concluída */}
        <span className={`text-sm ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</span>
        {isHabit && (
          <p className="text-xs text-slate-400">
            🔁 {describeSchedule(task)}
            {streak > 1 && <span className="ml-2 text-orange-500">🔥 {streak} dias seguidos</span>}
          </p>
        )}
        {carried && (
          <p className="text-xs text-amber-600 dark:text-amber-400">Pendente desde {formatDateBR(getStartISO(task))}</p>
        )}
      </div>

      <span className="hidden text-xs text-slate-400 sm:inline">{task.category}</span>
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priority?.badge}`}>{priority?.label}</span>

      <button onClick={() => onEdit(task)} className="edit-btn" aria-label={`Editar "${task.title}"`} title="Editar">✎</button>
      <button
        onClick={() => onDelete(task.id)}
        className="delete-btn"
        aria-label={`Excluir "${task.title}"`}
        title={isHabit ? 'Excluir o hábito (apaga todo o histórico)' : 'Excluir'}
      >
        ✕
      </button>
    </li>
  )
}
