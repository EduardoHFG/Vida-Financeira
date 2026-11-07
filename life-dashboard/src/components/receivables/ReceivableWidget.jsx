import { useMemo, useState } from 'react'
import { FINANCE_CATEGORIES, RECEIVABLE_FILTERS } from '../../constants'
import { useFinanceStore } from '../../store/useFinanceStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { filterReceivables, summarizeReceivables } from '../../utils/receivables'
import ReceivableForm from './ReceivableForm'
import ReceivableItem from './ReceivableItem'

/**
 * Widget de valores a receber (componente container).
 *
 * Ao clicar em "Recebi", o valor vira uma RECEITA nas Finanças automaticamente
 * (e "Desfazer" remove essa receita), então o saldo continua sempre certo.
 *
 * Props:
 * - compact: versão resumida para a visão geral
 * - onOpen:  abre a seção completa (usado no modo compacto)
 */
export default function ReceivableWidget({ compact = false, onOpen }) {
  const receivables = useReceivableStore((s) => s.receivables)
  const addReceivable = useReceivableStore((s) => s.addReceivable)
  const markReceived = useReceivableStore((s) => s.markReceived)
  const markPending = useReceivableStore((s) => s.markPending)
  const deleteReceivable = useReceivableStore((s) => s.deleteReceivable)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)

  const [filter, setFilter] = useState('pending')
  const [showForm, setShowForm] = useState(false)

  const today = toISODate(new Date())
  const summary = useMemo(() => summarizeReceivables(receivables, today), [receivables, today])
  const visible = useMemo(() => {
    const list = filterReceivables(receivables, compact ? 'pending' : filter, today)
    return compact ? list.slice(0, 4) : list
  }, [receivables, filter, compact, today])

  const handleReceive = (item) => {
    const transactionId = crypto.randomUUID()
    const category = FINANCE_CATEGORIES.income.includes(item.category) ? item.category : 'Outros'
    const parcel = item.total > 1 ? ` (${item.occurrence}/${item.total})` : ''
    addTransaction({
      id: transactionId,
      type: 'income',
      amount: item.amount,
      category,
      date: today,
      description: `${item.from}${item.description ? ` – ${item.description}` : ''}${parcel}`,
    })
    markReceived(item.id, transactionId, today)
  }

  const handleUndo = (item) => {
    if (item.transactionId) deleteTransaction(item.transactionId)
    markPending(item.id)
  }

  const handleDelete = (item) => {
    if (item.status === 'received' && !confirm('Este valor já foi recebido.\n\nOK = excluir também a receita lançada nas Finanças\nCancelar = manter a receita no saldo')) {
      deleteReceivable(item.id)
      return
    }
    if (item.transactionId) deleteTransaction(item.transactionId)
    deleteReceivable(item.id)
  }

  const counts = {
    pending: summary.pendingCount,
    overdue: summary.overdueCount,
    received: receivables.length - summary.pendingCount,
    all: receivables.length,
  }

  return (
    <section className="card space-y-5" aria-labelledby="rec-title">
      <header className="flex items-center justify-between gap-3">
        <h2 id="rec-title" className="card-title">
          <span className="icon-badge bg-emerald-100 dark:bg-emerald-500/15">📥</span>
          Valores a receber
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
          <p className="stat-label">A receber</p>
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
              <p className="stat-label">Recebido no mês</p>
              <p className="stat-value text-emerald-600 dark:text-emerald-400">{formatCurrency(summary.receivedThisMonth)}</p>
              <p className="text-xs text-slate-400">já entrou no saldo</p>
            </div>
          </>
        )}
      </div>

      {!compact && showForm && (
        <ReceivableForm
          onAdd={(data) => {
            addReceivable(data)
            setFilter('pending')
            setShowForm(false)
          }}
        />
      )}

      {!compact && (
        <div className="segmented w-fit flex-wrap" role="group" aria-label="Filtrar">
          {RECEIVABLE_FILTERS.map((f) => (
            <button key={f.value} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
              <span className="ml-1.5 rounded-full bg-slate-200/70 px-1.5 text-[10px] dark:bg-slate-600/60">{counts[f.value]}</span>
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty">
          {receivables.length === 0 ? (
            <>
              <p className="text-2xl">💸</p>
              <p className="mt-1">Nenhum valor a receber cadastrado.</p>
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
            <ReceivableItem key={item.id} item={item} onReceive={handleReceive} onUndo={handleUndo} onDelete={handleDelete} />
          ))}
        </ul>
      )}
    </section>
  )
}
