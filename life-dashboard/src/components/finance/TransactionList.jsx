import { formatDateBR, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'

/** Ícone por categoria (deixa a lista mais fácil de ler de relance). */
const CATEGORY_ICONS = {
  Salário: '💼', Freelance: '🧑‍💻', Venda: '🏷️', Aluguel: '🏠', Reembolso: '↩️', Empréstimo: '🤝', Investimentos: '📈',
  Moradia: '🏠', Contas: '🧾', Cartão: '💳', Impostos: '🏛️', Alimentação: '🍽️', Transporte: '🚗', Lazer: '🎮', Saúde: '🩺', Educação: '📚', Outros: '📦',
}

/** Etiqueta que indica se a ocorrência é fixa mensal ou uma parcela. */
function RecurrenceBadge({ item }) {
  if (item.recurrence === 'monthly') return <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">🔁 Mensal</span>
  if (item.recurrence === 'installments') return <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">{item.occurrence}/{item.total}</span>
  return null
}

/**
 * Lista das ocorrências mais recentes (já expandidas pelo componente pai).
 *
 * Props:
 * - transactions: ocorrências ordenadas (cada uma tem `occurrence` e `total`)
 * - onEdit:       abre a edição do lançamento
 * - onDelete:     remove o LANÇAMENTO inteiro (todas as ocorrências dele)
 */
export default function TransactionList({ transactions, onEdit, onDelete }) {
  if (transactions.length === 0) {
    return <p className="empty mt-2">Nenhuma transação registrada ainda.</p>
  }

  return (
    <ul className="-mx-2">
      {transactions.map((t) => {
        const isIncome = t.type === 'income'
        const isRecurring = (t.recurrence ?? 'once') !== 'once'
        return (
          // A chave inclui a ocorrência, pois o mesmo lançamento aparece várias vezes.
          <li key={`${t.id}-${t.occurrence}`} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ${isIncome ? 'bg-emerald-50 dark:bg-emerald-500/10' : 'bg-red-50 dark:bg-red-500/10'}`}>
              {CATEGORY_ICONS[t.category] ?? '💳'}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {t.description || t.category}
                <RecurrenceBadge item={t} />
                {t.date > toISODate(new Date()) && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">Prevista</span>}
              </p>
              <p className="text-xs text-slate-400">{t.category} · {formatDateBR(t.date)}</p>
            </div>

            <span className={`tabular whitespace-nowrap text-sm font-bold ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {isIncome ? '+' : '−'} {formatCurrency(t.amount)}
            </span>

            <button onClick={() => onEdit(t)} className="edit-btn" aria-label="Editar transação" title="Editar">✎</button>
            <button
              onClick={() => onDelete(t.id)}
              className="delete-btn"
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
