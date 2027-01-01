import { AnimatePresence, m } from 'motion/react'
import { ChevronDown, Inbox, Plus, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BILL_CONFIG, FINANCE_CATEGORIES } from '../../constants'
import { removeWithUndo } from '../../lib/undo'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePayableStore } from '../../store/usePayableStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { toast } from '../../store/useToastStore'
import { filterBills, groupBillsByPerson, summarizeBills } from '../../utils/bills'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import ConfirmDialog from '../ui/ConfirmDialog'
import { foldMotion, itemMotion } from '../ui/motion'
import Modal from '../ui/Modal'
import BillForm from './BillForm'
import BillItem from './BillItem'
import SlidingPill from '../ui/SlidingPill'

const STORES = { receivable: useReceivableStore, payable: usePayableStore }
const ICONS = { receivable: Inbox, payable: Send }

/** Texto do lançamento criado nas Finanças. */
const transactionText = (item) =>
  `${item.from}${item.description ? ` – ${item.description}` : ''}${item.total > 1 ? ` (${item.occurrence}/${item.total})` : ''}`

/**
 * Uma pessoa/empresa com várias contas: o nome aparece uma vez, com o total que falta.
 * A seta abre a lista de todas as contas (parcelas) dela.
 */
function PersonGroup({ group, config, open, onToggle, children }) {
  const initials = group.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  const allDone = group.pending === 0
  const listId = `bills-${config.section}-${group.key.replace(/[^a-z0-9]+/g, '-')}`
  const summary = [
    `${group.items.length} ${group.items.length === 1 ? 'conta' : 'contas'}`,
    group.overdue > 0 ? `${group.overdue} ${group.overdue === 1 ? 'atrasada' : 'atrasadas'}` : null,
    group.done > 0 && !allDone ? `${config.doneLabel.toLowerCase()} ${formatCurrency(group.done)}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <m.li {...itemMotion} className="list-row px-0 py-1">
      <button type="button" className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition duration-200 ease-soft hover:bg-ink/[.05]" aria-expanded={open} aria-controls={listId} onClick={onToggle}>
        <span className="relative hidden shrink-0 sm:block" aria-hidden="true">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/10 text-sm font-bold text-ink/75">{initials || '?'}</span>
          {group.overdue > 0 && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-data-out ring-2 ring-canvas" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold leading-snug">{group.name}</span>
          <span className={`block text-sm ${group.overdue > 0 ? 'font-medium text-loss' : 'text-muted'}`}>{summary}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="tabular block whitespace-nowrap text-base font-semibold">{formatCurrency(allDone ? group.done : group.pending)}</span>
          <span className="block text-xs text-muted">{allDone ? config.doneLabel.toLowerCase() : config.pendingLabel.toLowerCase()}</span>
        </span>
        <ChevronDown size={20} className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.div key="lista" id={listId} className="overflow-hidden" {...foldMotion}>
            <ul className="mb-2 ml-2 border-l-2 border-ink/10 pl-2 sm:ml-7">{children}</ul>
          </m.div>
        )}
      </AnimatePresence>
    </m.li>
  )
}

/**
 * Contas a receber ou a pagar (`kind`).
 * Ao concluir, o valor vira um lançamento nas Finanças; "Desfazer" remove esse lançamento.
 *
 * Props:
 * - kind: 'receivable' | 'payable'
 */
export default function BillWidget({ kind }) {
  const config = BILL_CONFIG[kind]
  const useStore = STORES[kind]
  const Icon = ICONS[kind]
  const items = useStore((s) => s.items)
  const addBill = useStore((s) => s.addBill)
  const updateBill = useStore((s) => s.updateBill)
  const markDone = useStore((s) => s.markDone)
  const markPending = useStore((s) => s.markPending)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)

  const [filter, setFilter] = useState('pending')
  const [modal, setModal] = useState(null) // null | { item? }
  const [confirming, setConfirming] = useState(null)
  const [openGroups, setOpenGroups] = useState(() => new Set())

  const today = toISODate(new Date())
  const summary = useMemo(() => summarizeBills(items, today), [items, today])
  const visible = useMemo(() => filterBills(items, filter, today), [items, filter, today])
  // Um nome por pessoa: quem tem várias contas vira um grupo que abre na seta.
  const groups = useMemo(() => groupBillsByPerson(visible, today), [visible, today])
  const toggleGroup = (key) =>
    setOpenGroups((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const transactionCategory = (item) => (FINANCE_CATEGORIES[config.transactionType].includes(item.category) ? item.category : 'Outros')

  const handleDone = (item) => {
    const transactionId = crypto.randomUUID()
    addTransaction({
      id: transactionId,
      type: config.transactionType,
      amount: item.amount,
      category: transactionCategory(item),
      date: today,
      description: transactionText(item),
    })
    markDone(item.id, transactionId, today)
    toast(`${config.doneLabel}: ${item.from}`)
  }

  const handleUndo = (item) => {
    if (item.transactionId) deleteTransaction(item.transactionId)
    markPending(item.id)
  }

  /** Exclui com "Desfazer"; se havia lançamento ligado, pode levá-lo junto. */
  const remove = (item, withTransaction) => {
    const steps = [{ store: useStore, field: 'items', match: (b) => b.id === item.id }]
    if (withTransaction && item.transactionId) steps.push({ store: useFinanceStore, field: 'transactions', match: (t) => t.id === item.transactionId })
    removeWithUndo(`Excluído: ${item.from}`, steps)
  }

  const requestDelete = (item) => {
    if (item.status === 'done' && item.transactionId) setConfirming(item)
    else remove(item, false)
  }

  /** Salva a edição e mantém o lançamento ligado com os mesmos dados. */
  const handleSave = (data) => {
    const editing = modal.item
    if (!editing) {
      addBill(data)
      setFilter('pending')
      toast(kind === 'payable' ? 'Conta adicionada' : 'Valor a receber adicionado')
    } else {
      updateBill(editing.id, data)
      if (editing.transactionId) {
        const updated = { ...editing, ...data }
        updateTransaction(editing.transactionId, {
          type: config.transactionType,
          amount: data.amount,
          category: transactionCategory(updated),
          date: editing.doneAt,
          description: transactionText(updated),
        })
      }
      toast('Alterações salvas')
    }
    setModal(null)
  }

  const filters = [
    { value: 'pending', label: 'Pendentes', count: summary.pendingCount },
    { value: 'overdue', label: 'Atrasados', count: summary.overdueCount },
    { value: 'done', label: config.doneFilter, count: items.length - summary.pendingCount },
    { value: 'all', label: 'Todos', count: items.length },
  ]

  return (
    <section className="card space-y-5" aria-labelledby={`${kind}-title`}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${kind}-title`} className="card-title">
          <span className="icon-badge">
            <Icon size={20} aria-hidden="true" />
          </span>
          {config.title}
        </h2>
        <button onClick={() => setModal({})} className="btn-primary">
          <Plus size={18} aria-hidden="true" />
          {config.newLabel}
        </button>
      </header>

      <div className="stat-grid">
        <div className="stat">
          <p className="stat-label">{config.pendingLabel}</p>
          <p className="stat-value">{formatCurrency(summary.pending)}</p>
          <p className="text-sm text-muted">{summary.pendingCount} pendente(s)</p>
        </div>
        <div className="stat">
          <p className="stat-label">Atrasado</p>
          <p className={`stat-value ${summary.overdue > 0 ? 'text-loss' : ''}`}>{formatCurrency(summary.overdue)}</p>
          <p className="text-sm text-muted">{summary.overdueCount} item(ns)</p>
        </div>
        <div className="stat">
          <p className="stat-label">Próximos 30 dias</p>
          <p className="stat-value">{formatCurrency(summary.next30)}</p>
          <p className="text-sm text-muted">{summary.next30Count} item(ns)</p>
        </div>
        <div className="stat">
          <p className="stat-label">{config.doneMonthLabel}</p>
          <p className="stat-value">{formatCurrency(summary.doneThisMonth)}</p>
          <p className="text-sm text-muted">já entrou no saldo</p>
        </div>
      </div>

      <div className="segmented grid grid-cols-2 rounded-3xl sm:inline-flex sm:rounded-full" role="group" aria-label="Filtrar">
        <SlidingPill />
        {filters.map((f) => (
          <button key={f.value} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
            {f.label}
            <span className="tabular ml-1.5 rounded-full bg-ink/10 px-1.5 text-xs">{f.count}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          {items.length === 0 ? (
            <>
              <p>{config.empty}</p>
              <button onClick={() => setModal({})} className="btn-outline mt-4">
                Cadastrar a primeira
              </button>
            </>
          ) : (
            <p>Nada nesse filtro.</p>
          )}
        </div>
      ) : (
        <ul className="-mx-2">
          <AnimatePresence initial={false}>
            {groups.map((group) => {
              const row = (item, compact) => (
                <BillItem key={item.id} item={item} config={config} compact={compact} onDone={handleDone} onUndo={handleUndo} onEdit={(bill) => setModal({ item: bill })} onDelete={requestDelete} />
              )
              if (group.items.length === 1) return row(group.items[0], false)
              return (
                <PersonGroup key={`g:${group.key}`} group={group} config={config} open={openGroups.has(group.key)} onToggle={() => toggleGroup(group.key)}>
                  {group.items.map((item) => row(item, true))}
                </PersonGroup>
              )
            })}
          </AnimatePresence>
        </ul>
      )}

      {modal && (
        <Modal title={modal.item ? `Editar: ${modal.item.from}` : config.addLabel} onClose={() => setModal(null)}>
          <BillForm config={config} initial={modal.item} onSubmit={handleSave} />
        </Modal>
      )}

      {confirming && (
        <ConfirmDialog
          title="Excluir este item?"
          message={`"${confirming.from}" já foi marcado como ${config.doneLabel.toLowerCase()}. O lançamento criado nas Finanças pode ser excluído junto ou continuar no saldo.`}
          actions={[
            { label: 'Manter lançamento', tone: 'default', onClick: () => remove(confirming, false) },
            { label: 'Excluir os dois', tone: 'danger', onClick: () => remove(confirming, true) },
          ]}
          onClose={() => setConfirming(null)}
        />
      )}
    </section>
  )
}
