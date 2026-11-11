import { AnimatePresence } from 'motion/react'
import { ChevronLeft, ChevronRight, ListChecks, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES, WEEKDAYS } from '../../constants'
import { removeWithUndo } from '../../lib/undo'
import { useTaskStore } from '../../store/useTaskStore'
import { toast } from '../../store/useToastStore'
import { addDays, formatDateBR, parseISODate, startOfWeek, toISODate } from '../../utils/dates'
import { getRecurrence, getStreak, isTaskDone, tasksForDay } from '../../utils/habits'
import ConfirmDialog from '../ui/ConfirmDialog'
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
        const dot = list.length === 0 ? 'bg-transparent' : done === list.length ? 'bg-data-in' : iso <= today ? 'bg-warn' : 'bg-ink/25'
        return (
          <button
            key={iso}
            type="button"
            onClick={() => onSelect(iso)}
            aria-pressed={isSelected}
            aria-label={`${formatDateBR(iso)}: ${done} de ${list.length} concluídas`}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold transition duration-200 ease-soft active:scale-95 ${
              isSelected ? 'bg-ink text-canvas' : `hover:bg-ink/[.06] ${iso === today ? 'text-ink' : 'text-muted'}`
            }`}
          >
            <span className="text-xs font-medium opacity-80">{WEEKDAYS[date.getDay()].label}</span>
            <span className="tabular text-base">{date.getDate()}</span>
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Check-in: tarefas e hábitos de cada dia, com navegação pelos dias anteriores e próximos.
 * Componente "container": conecta a store aos componentes visuais.
 */
export default function TaskWidget() {
  const tasks = useTaskStore((s) => s.tasks)
  const addTask = useTaskStore((s) => s.addTask)
  const updateTask = useTaskStore((s) => s.updateTask)
  const toggleTask = useTaskStore((s) => s.toggleTask)

  const today = toISODate(new Date())

  // Estado de interface — não precisa ser persistido.
  const [selected, setSelected] = useState(today)
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [confirming, setConfirming] = useState(null)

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
  const hasClearable = tasks.some((t) => getRecurrence(t) === 'once' && t.completed)
  const isToday = selected === today
  const isFuture = selected > today
  const dayTitle = isToday ? 'Check-in de hoje' : `Check-in de ${formatDateBR(selected)}`
  const moveWeek = (delta) => setSelected(toISODate(addDays(parseISODate(selected), delta * 7)))

  const remove = (task) =>
    removeWithUndo(`Excluído: ${task.title}`, [{ store: useTaskStore, field: 'tasks', match: (t) => t.id === task.id }])

  /** Hábito com histórico pede confirmação; o resto é excluído na hora, com "Desfazer". */
  const requestDelete = (task) => {
    const hasHistory = getRecurrence(task) !== 'once' && Object.keys(task.completions ?? {}).length > 0
    if (hasHistory) setConfirming(task)
    else remove(task)
  }

  const clearCompleted = () =>
    removeWithUndo('Tarefas concluídas removidas', [
      { store: useTaskStore, field: 'tasks', match: (t) => getRecurrence(t) === 'once' && t.completed },
    ])

  return (
    <section id="checkin" tabIndex={-1} className="card scroll-mt-6 space-y-5 outline-none" aria-labelledby="tasks-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tasks-title" className="card-title">
          <span className="icon-badge">
            <ListChecks size={20} aria-hidden="true" />
          </span>
          {dayTitle}
        </h2>
        <div className="flex items-center gap-2">
          <span className="badge tile tabular hidden px-3 py-1 text-sm sm:inline-flex">
            {doneCount}/{dayTasks.length} concluídas
          </span>
          <button type="button" className="btn-primary min-h-10 px-4 text-sm" onClick={() => setCreating(true)}>
            <Plus size={18} aria-hidden="true" />
            Novo
          </button>
        </div>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn-ghost" onClick={() => moveWeek(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
            Semana anterior
          </button>
          {!isToday && (
            <button type="button" className="btn-ghost font-semibold text-ink" onClick={() => setSelected(today)}>
              Hoje
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={() => moveWeek(1)}>
            Próxima
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <WeekStrip tasks={tasks} selected={selected} today={today} onSelect={setSelected} />
      </div>

      {/* O que falta para fechar o dia */}
      {dayTasks.length > 0 && pending.length > 0 && !isFuture && (
        <div className="rounded-3xl border border-warn/30 bg-warn/10 p-4" role="status">
          <p className="text-base font-semibold text-warn">
            {pending.length === 1 ? 'Falta 1' : `Faltam ${pending.length}`} para finalizar {isToday ? 'hoje' : 'esse dia'}
          </p>
          <p className="mt-1 text-sm text-ink/75">{pending.map((t) => t.title).join(' · ')}</p>
        </div>
      )}
      {dayTasks.length > 0 && pending.length === 0 && (
        <p className="rounded-3xl bg-data-in/10 p-4 text-base font-semibold text-gain" role="status">
          Tudo concluído {isToday ? 'hoje' : 'nesse dia'}!
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="segmented" role="group" aria-label="Filtrar por situação">
          {STATUS_FILTERS.map((f) => (
            <button key={f.value} aria-pressed={status === f.value} onClick={() => setStatus(f.value)}>
              {f.label}
            </button>
          ))}
        </div>

        <select className="input ml-auto w-auto" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrar por categoria">
          <option value="all">Todas as categorias</option>
          {TASK_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {visibleTasks.length === 0 ? (
        <p className="empty">{dayTasks.length === 0 ? 'Nada para esse dia. Toque em Novo para criar uma tarefa ou um hábito.' : 'Nada nesse filtro.'}</p>
      ) : (
        <ul className="-mx-1 space-y-1">
          <AnimatePresence initial={false}>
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
                onDelete={requestDelete}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {hasClearable && (
        <button onClick={clearCompleted} className="btn-ghost">
          Limpar tarefas concluídas
        </button>
      )}

      {creating && (
        <Modal title="Novo check-in" onClose={() => setCreating(false)} wide>
          <TaskForm
            defaultDate={selected}
            onSubmit={(data) => {
              addTask(data)
              setCreating(false)
              toast(data.recurrence === 'once' ? 'Tarefa adicionada' : 'Hábito criado')
            }}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Editar check-in" onClose={() => setEditing(null)} wide>
          <TaskForm
            initial={editing}
            onSubmit={(data) => {
              updateTask(editing.id, data)
              setEditing(null)
              toast('Alterações salvas')
            }}
          />
        </Modal>
      )}

      {confirming && (
        <ConfirmDialog
          title="Excluir hábito?"
          message={`"${confirming.title}" tem ${Object.keys(confirming.completions).length} dia(s) de histórico. Ao excluir, esse histórico também é apagado.`}
          actions={[{ label: 'Excluir hábito', tone: 'danger', onClick: () => remove(confirming) }]}
          onClose={() => setConfirming(null)}
        />
      )}
    </section>
  )
}
