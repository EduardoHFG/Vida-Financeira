import { formatDateBR } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'

/** Etiqueta que indica se a ocorrência é fixa mensal ou uma parcela. */
function RecurrenceBadge({ item }) {
  if (item.recurrence === 'monthly') return <span className="ml-2 rounded bg-indigo-100 px-1.5 text-xs text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">🔁 Mensal</span>
  if (item.recurrence === 'installments') return <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">Parcela {item.occurrence}/{item.total}</span>
  return null
}

/**
 * Lista das ocorrências mais recentes (já expandidas pelo componente pai).
 *
 * Props:
 * - transactions: ocorrências ordenadas (cada uma tem `occurrence` e `total`)
 * - onDelete:     remove o LANÇAMENTO inteiro (todas as ocorrências dele)
 */
export default function TransactionList({ transactions, onDelete }) {
  if (transactions.length === 0) {
    return <p className="py-4 text-center text-sm text-slate-400">Nenhuma transação registrada ainda.</p>
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {transactions.map((t) => {
        const isIncome = t.type === 'income'
        const isRecurring = (t.recurrence ?? 'once') !== 'once'
        return (
          // A chave inclui a ocorrência, pois o mesmo lançamento aparece várias vezes.
          <li key={`${t.id}-${t.occurrence}`} className="group flex items-center gap-3 py-2">
            <div className="flex-1">
              <p className="text-sm font-medium">
                {t.description || t.category}
                <RecurrenceBadge item={t} />
              </p>
              <p className="text-xs text-slate-400">{t.category} · {formatDateBR(t.date)}</p>
            </div>

            <span className={`text-sm font-semibold ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {isIncome ? '+' : '−'} {formatCurrency(t.amount)}
            </span>

            <button
              onClick={() => onDelete(t.id)}
              className="text-slate-400 opacity-0 transition hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
              aria-label="Excluir transação"
              title={isRecurring ? 'Excluir (remove todas as ocorrências)' : 'Excluir'}
            >
              ✕
            </button>
          </li>
        )
      })}
    </ul>
  )
}
