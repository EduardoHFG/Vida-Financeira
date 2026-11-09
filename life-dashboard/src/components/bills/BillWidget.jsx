import { useMemo, useState } from 'react'
import { BILL_CONFIG, FINANCE_CATEGORIES } from '../../constants'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePayableStore } from '../../store/usePayableStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { filterBills, summarizeBills } from '../../utils/bills'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import Modal from '../ui/Modal'
import BillForm from './BillForm'
import BillItem from './BillItem'

const STORES = { receivable: useReceivableStore, payable: usePayableStore }

/** Texto do lançamento criado nas Finanças. */
const transactionText = (item) =>
  `${item.from}${item.description ? ` – ${item.description}` : ''}${item.total > 1 ? ` (${item.occurrence}/${item.total})` : ''}`

/**
 * Contas a receber ou a pagar (`kind`).
 * Ao concluir, o valor vira um lançamento nas Finanças; "Desfazer" remove esse lançamento.
 *
 * Props:
 * - kind:    'receivable' | 'payable'
 * - compact: versão resumida para a visão geral
 * - onOpen:  abre a seção completa (modo compacto)
 */
export default function BillWidget({ kind, compact = false, onOpen }) {
  const config = BILL_CONFIG[kind]
  const useStore = STORES[kind]
  const items = useStore((s) => s.items)
  const addBill = useStore((s) => s.addBill)
  const updateBill = useStore((s) => s.updateBill)
  const markDone = useStore((s) => s.markDone)
  const markPending = useStore((s) => s.markPending)
  const deleteBill = useStore((s) => s.deleteBill)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)

  const [filter, setFilter] = useState('pending')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)

  const today = toISODate(new Date())
  const summary = useMemo(() => summarizeBills(items, today), [items, today])
  const visible = useMemo(() => {
    const list = filterBills(items, compact ? 'pending' : filter, today)
    return compact ? list.slice(0, 4) : list
  }, [items, filter, compact, today])

  const transactionCategory = (item) =>
    FINANCE_CATEGORIES[config.transactionType].includes(item.category) ? item.category : 'Outros'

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
  }

  const handleUndo = (item) => {
    if (item.transactionId) deleteTransaction(item.transactionId)
    markPending(item.id)
  }

  const handleDelete = (item) => {
    if (item.status === 'done' && !confirm(config.doneConfirm)) {
      deleteBill(item.id)
      return
    }
    if (item.transactionId) deleteTransaction(item.transactionId)
    deleteBill(item.id)
  }

  /** Salva a edição e mantém o lançamento ligado com os mesmos dados. */
  const handleEdit = (data) => {
    updateBill(editing.id, data)
    if (editing.transactionId) {
      const updated = { ...editing, ...data, description: data.description.trim(), from: data.from.trim() }
      updateTransaction(editing.transactionId, {
        type: config.transactionType,
        amount: data.amount,
        category: transactionCategory(updated),
        date: editing.doneAt,
        description: transactionText(updated),
      })
    }
    setEditing(null)
  }

  const filters = [
    { value: 'pending', label: 'Pendentes', count: summary.pendingCount },
    { value: 'overdue', label: 'Atrasados', count: summary.overdueCount },
    { value: 'done', label: config.doneFilter, count: items.length - summary.pendingCount },
    { value: 'all', label: 'Todos', count: items.length },
  ]

  return (
    <section className="card space-y-5" aria-label={config.title}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="card-title">
          <span className={`icon-badge ${config.iconBg}`}>{config.icon}</span>
          {config.title}
        </h2>
        {compact ? (
          <button onClick={onOpen} className="btn-ghost text-xs font-semibold text-indigo-600 dark:text-indigo-400">Ver tudo →</button>
        ) : (
          <button onClick={() => setShowForm((v) => !v)} className={showForm ? 'btn-outline' : 'btn-primary'}>
            {showForm ? 'Fechar' : '+ Novo'}
          </button>
        )}
      </header>

      <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
        <div className="stat">
          <p className="stat-label">{config.pendingLabel}</p>
          <p className="stat-value text-indigo-600 dark:text-indigo-400">{formatCurrency(summary.pending)}</p>
          <p className="text-xs text-slate-400">{summary.pendingCount} pendente(s)</p>
        </div>
        <div className="stat">
          <p className="stat-label">Atrasado</p>
          <p className={`stat-value ${summary.overdue > 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{formatCurrency(summary.overdue)}</p>
          <p className="text-xs text-slate-400">{summary.overdueCount} item(ns)</p>
        </div>
        {!compact && (
          <>
            <div className="stat">
              <p className="stat-label">Próx. 30 dias</p>
              <p className="stat-value">{formatCurrency(summary.next30)}</p>
              <p className="text-xs text-slate-400">{summary.next30Count} item(ns)</p>
            </div>
            <div className="stat">
              <p className="stat-label">{config.doneMonthLabel}</p>
              <p className="stat-value">{formatCurrency(summary.doneThisMonth)}</p>
              <p className="text-xs text-slate-400">já entrou no saldo</p>
            </div>
          </>
        )}
      </div>

      {!compact && showForm && (
        <BillForm
          config={config}
          onSubmit={(data) => {
            addBill(data)
            setFilter('pending')
            setShowForm(false)
          }}
        />
      )}

      {!compact && (
        <div className="segmented w-fit flex-wrap" role="group" aria-label="Filtrar">
          {filters.map((f) => (
            <button key={f.value} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
              <span className="ml-1.5 rounded-full bg-slate-200/70 px-1.5 text-[10px] dark:bg-slate-600/60">{f.count}</span>
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty">
          {items.length === 0 ? (
            <>
              <p>{config.empty}</p>
              {!compact && !showForm && (
                <button onClick={() => setShowForm(true)} className="btn-outline mt-3">Cadastrar o primeiro</button>
              )}
            </>
          ) : (
            <p>Nada nesse filtro 🎉</p>
          )}
        </div>
      ) : (
        <ul className="-mx-2 divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((item) => (
            <BillItem key={item.id} item={item} config={config} onDone={handleDone} onUndo={handleUndo} onEdit={setEditing} onDelete={handleDelete} />
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={`Editar: ${editing.from}`} onClose={() => setEditing(null)}>
          <BillForm config={config} initial={editing} onSubmit={handleEdit} />
        </Modal>
      )}
    </section>
  )
}
