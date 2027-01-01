import { AnimatePresence, m } from 'motion/react'
import { Flag, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { removeWithUndo } from '../../lib/undo'
import { useGoalStore } from '../../store/useGoalStore'
import { toast } from '../../store/useToastStore'
import { formatDateBR, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { goalProgress } from '../../utils/goals'
import { LIMITS, isFilled, isValidAmount, isValidISODate } from '../../utils/validation'
import Modal from '../ui/Modal'
import MoneyInput from '../ui/MoneyInput'
import { itemMotion } from '../ui/motion'
import SlidingPill from '../ui/SlidingPill'

/** Criar ou editar uma meta. */
function GoalForm({ initial, onSubmit }) {
  const today = toISODate(new Date())
  const [name, setName] = useState(initial?.name ?? '')
  const [target, setTarget] = useState(initial ? String(initial.target) : '')
  const [saved, setSaved] = useState(initial ? String(initial.saved) : '')
  const [deadline, setDeadline] = useState(initial?.deadline ?? '')
  const [tried, setTried] = useState(false)

  const errors = {
    name: isFilled(name) ? null : 'Dê um nome para a meta (ex.: Viagem).',
    target: isValidAmount(target) ? null : 'Digite quanto quer juntar.',
    saved: saved === '' || isValidAmount(saved, { allowZero: true }) ? null : 'Valor inválido.',
    deadline: !isValidISODate(deadline) ? 'Escolha até quando quer chegar lá.' : !initial && deadline < today ? 'Escolha uma data a partir de hoje.' : null,
  }
  const show = (field) => (tried ? errors[field] : null)

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!Object.values(errors).some(Boolean)) onSubmit({ name: name.trim(), target: Number(target), saved: Number(saved) || 0, deadline })
      }}
    >
      <div>
        <label className="label" htmlFor="goal-name">
          Nome da meta
        </label>
        <input id="goal-name" className="input" placeholder="Ex.: Viagem, Reserva de emergência, Notebook" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(show('name')) || undefined} />
        {show('name') && <p className="field-error">{show('name')}</p>}
      </div>
      <div>
        <label className="label" htmlFor="goal-target">
          Quanto quer juntar
        </label>
        <MoneyInput id="goal-target" value={target} onChange={setTarget} invalid={Boolean(show('target'))} />
        {show('target') && <p className="field-error">{show('target')}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="goal-saved">
            Quanto já tem guardado
          </label>
          <MoneyInput id="goal-saved" size="base" value={saved} onChange={setSaved} invalid={Boolean(show('saved'))} />
          {show('saved') && <p className="field-error">{show('saved')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="goal-deadline">
            Até quando
          </label>
          <input id="goal-deadline" className="input" type="date" min={initial ? undefined : today} value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-invalid={Boolean(show('deadline')) || undefined} />
          {show('deadline') && <p className="field-error">{show('deadline')}</p>}
        </div>
      </div>
      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar alterações' : 'Criar meta'}
      </button>
    </form>
  )
}

/** Guardar ou retirar dinheiro de uma meta. */
function MoveForm({ goal, onSubmit }) {
  const [mode, setMode] = useState('in')
  const [amount, setAmount] = useState('')
  const [tried, setTried] = useState(false)
  const error = !isValidAmount(amount) ? 'Digite um valor.' : mode === 'out' && Number(amount) > goal.saved ? `Você tem ${formatCurrency(goal.saved)} nesta meta.` : null

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!error) onSubmit(mode === 'in' ? Number(amount) : -Number(amount))
      }}
    >
      <div className="segmented grid w-full grid-cols-2" role="group" aria-label="Guardar ou retirar">
        <SlidingPill />
        <button type="button" aria-pressed={mode === 'in'} onClick={() => setMode('in')}>
          Guardar
        </button>
        <button type="button" aria-pressed={mode === 'out'} onClick={() => setMode('out')}>
          Retirar
        </button>
      </div>
      <div>
        <label className="label" htmlFor="goal-move">
          {mode === 'in' ? 'Quanto você guardou' : 'Quanto você tirou'}
        </label>
        <MoneyInput id="goal-move" value={amount} onChange={setAmount} invalid={tried && Boolean(error)} />
        {tried && error && <p className="field-error">{error}</p>}
      </div>
      <button type="submit" className="btn-primary w-full">
        Confirmar
      </button>
    </form>
  )
}

/** Uma meta: progresso, prazo e quanto guardar por mês. */
function GoalItem({ goal, today, onMove, onEdit, onDelete }) {
  const progress = goalProgress(goal, today)
  const percent = Math.round(progress.ratio * 100)
  const done = progress.status === 'done'

  return (
    <m.li {...itemMotion} className="stat group flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <span className={`icon-badge max-[359px]:hidden ${done ? 'bg-data-in/15 text-gain' : ''}`} aria-hidden="true">
          {done ? <Trophy size={20} /> : <Flag size={20} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-snug">{goal.name}</p>
          <p className="text-sm text-muted">Até {formatDateBR(goal.deadline)}</p>
        </div>
        <button className="edit-btn h-10 w-9" title="Editar" aria-label={`Editar ${goal.name}`} onClick={onEdit}>
          <Pencil size={16} aria-hidden="true" />
        </button>
        <button className="delete-btn -ml-2 h-10 w-9" title="Excluir" aria-label={`Excluir ${goal.name}`} onClick={onDelete}>
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <p className="tabular text-xl font-semibold">{formatCurrency(goal.saved)}</p>
          <p className="tabular text-sm text-muted">de {formatCurrency(goal.target)}</p>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={`${goal.name}: ${percent}%`}>
          <div className={`h-full rounded-full transition-[width] duration-500 ease-soft ${done ? 'bg-data-in' : 'bg-highlight'}`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      <p className={`text-sm font-medium ${done ? 'text-gain' : progress.status === 'late' ? 'text-warn' : 'text-ink/75'}`}>
        {done
          ? 'Meta alcançada!'
          : progress.status === 'late'
            ? `O prazo passou. Faltam ${formatCurrency(progress.remaining)}.`
            : progress.monthsLeft === 1
              ? `Faltam ${formatCurrency(progress.remaining)}: guarde tudo este mês.`
              : `Guarde ${formatCurrency(progress.perMonth)} por mês nos próximos ${progress.monthsLeft} meses (${percent}% feito).`}
      </p>

      <button type="button" className="btn-outline mt-auto w-full" onClick={onMove}>
        Guardar ou retirar
      </button>
    </m.li>
  )
}

/** Metas com prazo: quanto falta e quanto guardar por mês para chegar lá. */
export default function GoalsWidget() {
  const goals = useGoalStore((s) => s.goals)
  const { addGoal, updateGoal, addToGoal } = useGoalStore.getState()
  const [modal, setModal] = useState(null) // { type: 'form' | 'move', item? }
  const today = toISODate(new Date())
  const close = () => setModal(null)

  const remove = (goal) => removeWithUndo(`Meta excluída: ${goal.name}`, [{ store: useGoalStore, field: 'goals', match: (g) => g.id === goal.id }])

  return (
    <section className="card space-y-5" aria-labelledby="goals-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="goals-title" className="card-title">
          <span className="icon-badge">
            <Flag size={20} aria-hidden="true" />
          </span>
          Metas
        </h2>
        <button className="btn-primary min-h-10 px-4 text-sm" onClick={() => setModal({ type: 'form' })}>
          <Plus size={18} aria-hidden="true" />
          Nova meta
        </button>
      </header>

      {goals.length === 0 ? (
        <p className="empty">Crie uma meta com valor e prazo (ex.: viagem em julho, R$ 3.000). O site mostra quanto guardar por mês para chegar lá.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {goals.map((goal) => (
              <GoalItem
                key={goal.id}
                goal={goal}
                today={today}
                onMove={() => setModal({ type: 'move', item: goal })}
                onEdit={() => setModal({ type: 'form', item: goal })}
                onDelete={() => remove(goal)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {modal?.type === 'form' && (
        <Modal title={modal.item ? 'Editar meta' : 'Nova meta'} onClose={close}>
          <GoalForm
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updateGoal(modal.item.id, data)
              else addGoal(data)
              close()
              toast(modal.item ? 'Alterações salvas' : 'Meta criada')
            }}
          />
        </Modal>
      )}
      {modal?.type === 'move' && (
        <Modal title={modal.item.name} onClose={close}>
          <MoveForm
            goal={modal.item}
            onSubmit={(amount) => {
              addToGoal(modal.item.id, amount)
              close()
              const reached = amount > 0 && modal.item.saved + amount >= modal.item.target
              toast(reached ? 'Meta alcançada! Parabéns!' : amount > 0 ? 'Valor guardado' : 'Valor retirado')
            }}
          />
        </Modal>
      )}
    </section>
  )
}
