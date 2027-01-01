import { AnimatePresence } from 'motion/react'
import { ChevronLeft, ChevronRight, Dumbbell, History, ListChecks, PartyPopper, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CHECKIN_TABS, PRIORITIES, TASK_CATEGORIES, WEEKDAYS } from '../../constants'
import { removeWithUndo } from '../../lib/undo'
import { useTaskStore } from '../../store/useTaskStore'
import { toast } from '../../store/useToastStore'
import { addDays, formatDateBR, parseISODate, startOfWeek, toISODate } from '../../utils/dates'
import { getRecurrence, getStreak, isTaskDone, lastNoteBefore, MAX_NOTE, noteOn, taskList, tasksForDay } from '../../utils/habits'
import { isFilled } from '../../utils/validation'
import ConfirmDialog from '../ui/ConfirmDialog'
import Modal from '../ui/Modal'
import TaskForm from './TaskForm'
import TaskItem from './TaskItem'
import SlidingPill from '../ui/SlidingPill'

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

// Aba aberta: lembrada neste aparelho (só conveniência).
const TAB_KEY = 'vida-financeira:checkin-aba'
function readTab() {
  try {
    return localStorage.getItem(TAB_KEY) || 'geral'
  } catch {
    return 'geral'
  }
}

/** Criar ou renomear uma aba do check-in. */
function TabForm({ initial = '', onSubmit }) {
  const [name, setName] = useState(initial)
  const [tried, setTried] = useState(false)
  const error = isFilled(name) ? null : 'Escreva o nome da aba.'
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (!error) onSubmit(name.trim())
      }}
    >
      <input
        className="input"
        placeholder="Ex.: Estudos, Leitura, Dieta"
        maxLength={40}
        value={name}
        onChange={(e) => setName(e.target.value)}
        aria-label="Nome da aba"
        aria-invalid={Boolean(tried && error) || undefined}
      />
      {tried && error && <p className="field-error">{error}</p>}
      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar nome' : 'Criar aba'}
      </button>
    </form>
  )
}

/** Comentário de um item do check-in num dia (ex.: quanto pegou em cada exercício). */
function NoteForm({ task, day, workout, onSubmit }) {
  const current = noteOn(task, day)
  const [text, setText] = useState(current)
  const last = lastNoteBefore(task, day)
  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(text)
      }}
    >
      <p className="text-sm text-muted">
        {task.title} · {formatDateBR(day)}
      </p>
      <textarea
        className="input min-h-28 py-3"
        placeholder={workout ? 'Ex.: 4 x 10 com 40 kg, última série com 45 kg' : 'Escreva como foi'}
        maxLength={MAX_NOTE}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Comentário"
      />
      <p className="text-right text-xs text-muted tabular">
        {text.length}/{MAX_NOTE}
      </p>
      {last && (
        <p className="flex items-start gap-1.5 rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">
          <History size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Última vez ({formatDateBR(last.date)}): {last.text}
          </span>
        </p>
      )}
      <div className="flex gap-2">
        {current && (
          <button type="button" className="btn-outline flex-1" onClick={() => onSubmit('')}>
            Apagar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1">
          {current ? 'Salvar' : 'Salvar comentário'}
        </button>
      </div>
    </form>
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
  const lists = useTaskStore((s) => s.lists)
  const addList = useTaskStore((s) => s.addList)
  const renameList = useTaskStore((s) => s.renameList)
  const deleteList = useTaskStore((s) => s.deleteList)
  const setNote = useTaskStore((s) => s.setNote)

  const today = toISODate(new Date())

  // Estado de interface — não precisa ser persistido.
  const [selected, setSelected] = useState(today)
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [confirming, setConfirming] = useState(null)
  const [commenting, setCommenting] = useState(null)
  const [tabModal, setTabModal] = useState(null) // null | 'new' | 'rename'
  const [confirmTab, setConfirmTab] = useState(false)
  const [savedTab, setSavedTab] = useState(readTab)

  // Abas: Geral (o check-in de sempre), Treino e as que a pessoa criou.
  const tabs = [...CHECKIN_TABS, ...lists]
  const tab = tabs.some((t) => t.id === savedTab) ? savedTab : 'geral'
  const tabName = tabs.find((t) => t.id === tab).name
  const workout = tab === 'treino'
  const custom = lists.some((l) => l.id === tab)
  const openTab = (id) => {
    setSavedTab(id)
    setCategory('all')
    try {
      localStorage.setItem(TAB_KEY, id)
    } catch {
      // Sem armazenamento: só não lembra a aba.
    }
  }
  const tabTasks = useMemo(() => tasks.filter((t) => taskList(t) === tab), [tasks, tab])
  /** Quantos itens faltam hoje em cada aba (a bolinha com número). */
  const leftByTab = useMemo(() => {
    const left = {}
    for (const t of tasksForDay(tasks, selected, today)) if (!isTaskDone(t, selected)) left[taskList(t)] = (left[taskList(t)] ?? 0) + 1
    return left
  }, [tasks, selected, today])

  const dayTasks = useMemo(() => tasksForDay(tabTasks, selected, today), [tabTasks, selected, today])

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
  const hasClearable = tabTasks.some((t) => getRecurrence(t) === 'once' && t.completed)
  const isToday = selected === today
  const isFuture = selected > today
  const label = workout ? 'Treino' : 'Check-in'
  const dayTitle = isToday ? `${label} de hoje` : `${label} de ${formatDateBR(selected)}`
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
      { store: useTaskStore, field: 'tasks', match: (t) => taskList(t) === tab && getRecurrence(t) === 'once' && t.completed },
    ])

  return (
    <section id="checkin" tabIndex={-1} className="card scroll-mt-6 space-y-5 outline-none" aria-labelledby="tasks-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tasks-title" className="card-title">
          <span className="icon-badge">{workout ? <Dumbbell size={20} aria-hidden="true" /> : <ListChecks size={20} aria-hidden="true" />}</span>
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

      {/* Abas do check-in */}
      <div className="slide-chips relative -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Abas do check-in">
        <SlidingPill className="bg-ink" />
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => openTab(t.id)} className="chip inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4">
            {t.id === 'treino' && <Dumbbell size={15} aria-hidden="true" />}
            {t.name}
            {leftByTab[t.id] > 0 && (
              <span className="tabular rounded-full bg-ink/15 px-1.5 text-xs" aria-label={`${leftByTab[t.id]} pendentes`}>
                {leftByTab[t.id]}
              </span>
            )}
          </button>
        ))}
        <button type="button" className="chip inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-3 text-muted" onClick={() => setTabModal('new')}>
          <Plus size={15} aria-hidden="true" />
          Nova aba
        </button>
        {custom && (
          <>
            <button type="button" className="icon-btn h-10 w-10 shrink-0" aria-label={`Renomear a aba ${tabName}`} title="Renomear aba" onClick={() => setTabModal('rename')}>
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn h-10 w-10 shrink-0" aria-label={`Excluir a aba ${tabName}`} title="Excluir aba" onClick={() => setConfirmTab(true)}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn-ghost" aria-label="Semana anterior" onClick={() => moveWeek(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
            Anterior
          </button>
          {!isToday && (
            <button type="button" className="btn-ghost font-semibold text-ink" onClick={() => setSelected(today)}>
              Hoje
            </button>
          )}
          <button type="button" className="btn-ghost" aria-label="Próxima semana" onClick={() => moveWeek(1)}>
            Próxima
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <WeekStrip tasks={tabTasks} selected={selected} today={today} onSelect={setSelected} />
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
        <p className="enter flex items-center gap-2.5 rounded-3xl bg-data-in/10 p-4 text-base font-semibold text-gain" role="status">
          <PartyPopper size={20} className="pop-in shrink-0" aria-hidden="true" />
          Tudo concluído {isToday ? 'hoje' : 'nesse dia'}!
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="segmented" role="group" aria-label="Filtrar por situação">
          <SlidingPill />
          {STATUS_FILTERS.map((f) => (
            <button key={f.value} aria-pressed={status === f.value} onClick={() => setStatus(f.value)}>
              {f.label}
            </button>
          ))}
        </div>

        {tab === 'geral' && (
          <select className="input ml-auto w-auto max-w-full" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filtrar por categoria">
            <option value="all">Todas as categorias</option>
            {TASK_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      {visibleTasks.length === 0 ? (
        <p className="empty">
          {dayTasks.length > 0
            ? 'Nada nesse filtro.'
            : workout
              ? 'Nenhum exercício para esse dia. Toque em Novo para montar seu treino (ex.: Supino reto, 4 x 12 · 20 kg).'
              : 'Nada para esse dia. Toque em Novo para criar uma tarefa ou um hábito.'}
        </p>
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
                onComment={setCommenting}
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
        <Modal title={workout ? 'Novo exercício' : tab === 'geral' ? 'Novo check-in' : `Novo em ${tabName}`} onClose={() => setCreating(false)} wide>
          <TaskForm
            defaultDate={selected}
            workout={workout}
            onSubmit={(data) => {
              addTask({ ...data, list: tab })
              setCreating(false)
              toast(workout ? 'Exercício adicionado' : data.recurrence === 'once' ? 'Tarefa adicionada' : 'Hábito criado')
            }}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Editar check-in" onClose={() => setEditing(null)} wide>
          <TaskForm
            initial={editing}
            workout={taskList(editing) === 'treino'}
            onSubmit={(data) => {
              updateTask(editing.id, data)
              setEditing(null)
              toast('Alterações salvas')
            }}
          />
        </Modal>
      )}

      {commenting && (
        <Modal title={noteOn(commenting, selected) ? 'Editar comentário' : 'Comentário'} onClose={() => setCommenting(null)}>
          <NoteForm
            task={commenting}
            day={selected}
            workout={taskList(commenting) === 'treino'}
            onSubmit={(text) => {
              setNote(commenting.id, selected, text)
              setCommenting(null)
              toast(text.trim() ? 'Comentário salvo' : 'Comentário apagado')
            }}
          />
        </Modal>
      )}

      {tabModal && (
        <Modal title={tabModal === 'new' ? 'Nova aba no check-in' : 'Renomear aba'} onClose={() => setTabModal(null)}>
          <TabForm
            initial={tabModal === 'rename' ? tabName : ''}
            onSubmit={(name) => {
              if (tabModal === 'new') openTab(addList(name))
              else renameList(tab, name)
              setTabModal(null)
              toast(tabModal === 'new' ? 'Aba criada' : 'Nome salvo')
            }}
          />
        </Modal>
      )}

      {confirmTab && (
        <ConfirmDialog
          title={`Excluir a aba "${tabName}"?`}
          message={tabTasks.length ? `Os ${tabTasks.length} itens dessa aba também serão apagados, com o histórico.` : 'A aba está vazia.'}
          actions={[
            {
              label: 'Excluir aba',
              tone: 'danger',
              onClick: () => {
                deleteList(tab)
                openTab('geral')
                toast('Aba excluída')
              },
            },
          ]}
          onClose={() => setConfirmTab(false)}
        />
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
