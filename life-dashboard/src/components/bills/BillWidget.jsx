import { AnimatePresence } from 'motion/react'
import { Inbox, Plus, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BILL_CONFIG, FINANCE_CATEGORIES } from '../../constants'
import { removeWithUndo } from '../../lib/undo'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePayableStore } from '../../store/usePayableStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { toast } from '../../store/useToastStore'
import { filterBills, summarizeBills } from '../../utils/bills'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import ConfirmDialog from '../ui/ConfirmDialog'
import Modal from '../ui/Modal'
import BillForm from './BillForm'
import BillItem from './BillItem'

const STORES = { receivable: useReceivableStore, payable: usePayableStore }
const ICONS = { receivable: Inbox, payable: Send }

/** Texto do lançamento criado nas Finanças. */
const transactionText = (item) =>
  `${item.from}${item.description ? ` – ${item.description}` : ''}${item.total > 1 ? ` (${item.occurrence}/${item.total})` : ''}`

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

  const today = toISODate(new Date())
  const summary = useMemo(() => summarizeBills(items, today), [items, today])
  const visible = useMemo(() => filterBills(items, filter, today), [items, filter, today])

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

      <div className="grid grid-cols-2 gap-3">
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
            {visible.map((item) => (
              <BillItem key={item.id} item={item} config={config} onDone={handleDone} onUndo={handleUndo} onEdit={(bill) => setModal({ item: bill })} onDelete={requestDelete} />
            ))}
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
