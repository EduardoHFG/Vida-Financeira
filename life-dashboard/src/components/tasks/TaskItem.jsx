import { PRIORITIES } from '../../constants'
import { describeSchedule, getRecurrence } from '../../utils/habits'

/**
 * Uma linha da lista de tarefas.
 *
 * Props:
 * - task:     objeto da tarefa
 * - done:     está concluída HOJE? (calculado pelo pai, pois depende do dia)
 * - streak:   dias seguidos cumprindo o hábito (0 para tarefas de uma vez)
 * - onToggle: alterna concluída/pendente
 * - onDelete: remove a tarefa
 */
export default function TaskItem({ task, done, streak, onToggle, onDelete }) {
  const priority = PRIORITIES.find((p) => p.value === task.priority)
  const isHabit = getRecurrence(task) !== 'once'

  return (
    <li className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <input
        type="checkbox"
        checked={done}
        onChange={() => onToggle(task.id)}
        className="h-4 w-4 cursor-pointer accent-indigo-600"
        aria-label={`Concluir "${task.title}"`}
      />

      <div className="flex-1">
        {/* line-through = texto riscado quando está concluída */}
        <span className={`text-sm ${done ? 'text-slate-400 line-through' : ''}`}>{task.title}</span>
        {isHabit && (
          <p className="text-xs text-slate-400">
            🔁 {describeSchedule(task)}
            {streak > 1 && <span className="ml-2 text-orange-500">🔥 {streak} dias seguidos</span>}
          </p>
        )}
      </div>

      <span className="hidden text-xs text-slate-400 sm:inline">{task.category}</span>
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priority?.badge}`}>{priority?.label}</span>

      <button
        onClick={() => onDelete(task.id)}
        className="text-slate-400 opacity-0 transition hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
        aria-label={`Excluir "${task.title}"`}
        title={isHabit ? 'Excluir o hábito (apaga todo o histórico)' : 'Excluir'}
      >
        ✕
      </button>
    </li>
  )
}
