import { useMemo, useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES } from '../../constants'
import { useTaskStore } from '../../store/useTaskStore'
import { toISODate } from '../../utils/dates'
import { getStreak, isTaskDone, isTaskScheduled } from '../../utils/habits'
import TaskForm from './TaskForm'
import TaskItem from './TaskItem'

const STATUS_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'done', label: 'Concluídas' },
]

// Quanto menor o número, mais alta a prioridade (usado na ordenação).
const PRIORITY_WEIGHT = Object.fromEntries(PRIORITIES.map((p, index) => [p.value, index]))

/**
 * Widget completo de tarefas e hábitos: formulário + filtros + lista do dia.
 * Componente "container": conecta a store aos componentes visuais.
 */
export default function TaskWidget() {
  const tasks = useTaskStore((s) => s.tasks)
  const addTask = useTaskStore((s) => s.addTask)
  const toggleTask = useTaskStore((s) => s.toggleTask)
  const deleteTask = useTaskStore((s) => s.deleteTask)
  const clearCompleted = useTaskStore((s) => s.clearCompleted)

  // Estado de interface (filtros) — não precisa ser persistido.
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')

  const today = toISODate(new Date())

  /**
   * Estado derivado: o que aparece HOJE.
   * 1) só tarefas programadas para hoje (hábitos semanais somem nos outros dias)
   * 2) aplica os filtros  3) ordena: pendentes primeiro, depois por prioridade
   */
  const todayTasks = useMemo(() => tasks.filter((t) => isTaskScheduled(t, today)), [tasks, today])

  const visibleTasks = useMemo(() => {
    return todayTasks
      .filter((t) => {
        const done = isTaskDone(t, today)
        return status === 'pending' ? !done : status === 'done' ? done : true
      })
      .filter((t) => category === 'all' || t.category === category)
      .sort(
        (a, b) =>
          Number(isTaskDone(a, today)) - Number(isTaskDone(b, today)) ||
          PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority],
      )
  }, [todayTasks, today, status, category])

  const doneCount = todayTasks.filter((t) => isTaskDone(t, today)).length
  const hasClearable = tasks.some((t) => (t.recurrence ?? 'once') === 'once' && t.completed)

  return (
    <section className="card space-y-4" aria-labelledby="tasks-title">
      <header className="flex items-center justify-between">
        <h2 id="tasks-title" className="card-title">
          <span className="icon-badge bg-sky-100 dark:bg-sky-500/15">✅</span>
          Check-in de hoje
        </h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{doneCount}/{todayTasks.length} concluídas</span>
      </header>

      <TaskForm onAdd={addTask} />

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatus(f.value)}
            className={`btn-ghost ${status === f.value ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : ""}`}
          >
            {f.label}
          </button>
        ))}

        <select className="input ml-auto w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrar por categoria">
          <option value="all">Todas as categorias</option>
          {TASK_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {visibleTasks.length === 0 ? (
        <p className="empty">Nada por aqui 🎉</p>
      ) : (
        <ul className="space-y-1">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              done={isTaskDone(task, today)}
              streak={getStreak(task, today)}
              onToggle={(id) => toggleTask(id, today)}
              onDelete={deleteTask}
            />
          ))}
        </ul>
      )}

      {hasClearable && (
        <button onClick={clearCompleted} className="btn-ghost text-xs">
          Limpar tarefas concluídas
        </button>
      )}
    </section>
  )
}
