import { useMemo, useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES, WEEKDAYS } from '../../constants'
import { useTaskStore } from '../../store/useTaskStore'
import { addDays, formatDateBR, parseISODate, startOfWeek, toISODate } from '../../utils/dates'
import { getRecurrence, getStreak, isTaskDone, tasksForDay } from '../../utils/habits'
import Modal from '../ui/Modal'
import TaskForm from './TaskForm'
import TaskItem from './TaskItem'

const STATUS_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'done', label: 'Concluídas' },
]

// Quanto menor o número, mais alta a prioridade (usado na ordenação).
const PRIORITY_WEIGHT = Object.fromEntries(PRIORITIES.map((p, index) => [p.value, index]))

/** Faixa com os 7 dias da semana e a situação de cada um. */
function WeekStrip({ tasks, selected, today, onSelect }) {
  const monday = startOfWeek(parseISODate(selected))
  const days = Array.from({ length: 7 }, (_, i) => toISODate(addDays(monday, i)))

  return (
    <div className="grid grid-cols-7 gap-1">
      {days.map((iso) => {
        const date = parseISODate(iso)
        const list = tasksForDay(tasks, iso, today)
        const done = list.filter((t) => isTaskDone(t, iso)).length
        const isSelected = iso === selected
        const dot = list.length === 0 ? 'bg-transparent' : done === list.length ? 'bg-emerald-400' : iso <= today ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-600'
        return (
          <button
            key={iso}
            type="button"
            onClick={() => onSelect(iso)}
            aria-pressed={isSelected}
            aria-label={`${formatDateBR(iso)}: ${done} de ${list.length} concluídas`}
            className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
              isSelected
                ? 'bg-gradient-to-b from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : `hover:bg-slate-100 dark:hover:bg-slate-800 ${iso === today ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`
            }`}
          >
            <span className="text-[11px] font-medium opacity-80">{WEEKDAYS[date.getDay()].label}</span>
            <span className="text-sm">{date.getDate()}</span>
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Check-in: permite navegar pelos dias anteriores e próximos.
 * Componente "container": conecta a store aos componentes visuais.
 */
export default function TaskWidget() {
  const tasks = useTaskStore((s) => s.tasks)
  const addTask = useTaskStore((s) => s.addTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const toggleTask = useTaskStore((s) => s.toggleTask)
  const deleteTask = useTaskStore((s) => s.deleteTask)
  const clearCompleted = useTaskStore((s) => s.clearCompleted)

  const today = toISODate(new Date())

  // Estado de interface — não precisa ser persistido.
  const [selected, setSelected] = useState(today)
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [editing, setEditing] = useState(null)

  const dayTasks = useMemo(() => tasksForDay(tasks, selected, today), [tasks, selected, today])

  const visibleTasks = useMemo(() => {
    return dayTasks
      .filter((t) => {
        const done = isTaskDone(t, selected)
        return status === 'pending' ? !done : status === 'done' ? done : true
      })
      .filter((t) => category === 'all' || t.category === category)
      .sort(
        (a, b) =>
          Number(isTaskDone(a, selected)) - Number(isTaskDone(b, selected)) ||
          PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority],
      )
  }, [dayTasks, selected, status, category])

  const pending = dayTasks.filter((t) => !isTaskDone(t, selected))
  const doneCount = dayTasks.length - pending.length
  const hasClearable = tasks.some((t) => (t.recurrence ?? 'once') === 'once' && t.completed)
  const isToday = selected === today
  const isFuture = selected > today
  const dayTitle = isToday ? 'Check-in de hoje' : `Check-in de ${formatDateBR(selected)}`
  const moveWeek = (delta) => setSelected(toISODate(addDays(parseISODate(selected), delta * 7)))

  return (
    <section className="card space-y-4" aria-labelledby="tasks-title">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tasks-title" className="card-title">
          <span className="icon-badge bg-sky-100 dark:bg-sky-500/15">✅</span>
          {dayTitle}
        </h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {doneCount}/{dayTasks.length} concluídas
        </span>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn-ghost" onClick={() => moveWeek(-1)}>‹ Semana anterior</button>
          {!isToday && <button type="button" className="btn-ghost font-semibold text-indigo-600 dark:text-indigo-400" onClick={() => setSelected(today)}>Hoje</button>}
          <button type="button" className="btn-ghost" onClick={() => moveWeek(1)}>Próxima ›</button>
        </div>
        <WeekStrip tasks={tasks} selected={selected} today={today} onSelect={setSelected} />
      </div>

      {/* O que falta para fechar o dia */}
      {dayTasks.length > 0 && pending.length > 0 && !isFuture && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/20 dark:bg-amber-500/10" role="status">
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            ⏳ {pending.length === 1 ? 'Falta 1' : `Faltam ${pending.length}`} para finalizar {isToday ? 'hoje' : 'esse dia'}
          </p>
          <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">{pending.map((t) => t.title).join(' · ')}</p>
        </div>
      )}
      {dayTasks.length > 0 && pending.length === 0 && (
        <p className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" role="status">
          🎉 Tudo concluído {isToday ? 'hoje' : 'nesse dia'}!
        </p>
      )}

      <TaskForm onSubmit={addTask} defaultDate={selected} />

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatus(f.value)}
            className={`btn-ghost ${status === f.value ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : ''}`}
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
              day={selected}
              done={isTaskDone(task, selected)}
              locked={isFuture && getRecurrence(task) !== 'once'}
              streak={getStreak(task, today)}
              onToggle={(id) => toggleTask(id, selected)}
              onEdit={setEditing}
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

      {editing && (
        <Modal title="Editar check-in" onClose={() => setEditing(null)} wide>
          <TaskForm
            initial={editing}
            onSubmit={(data) => {
              updateTask(editing.id, data)
              setEditing(null)
            }}
          />
        </Modal>
      )}
    </section>
  )
}
