import { formatDateBR } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { describeDue, getReceivableStatus } from '../../utils/receivables'

const STATUS_STYLE = {
  received: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  overdue: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  today: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  pending: { dot: 'bg-indigo-500', badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
}

/**
 * Uma linha de valor a receber.
 *
 * Props:
 * - item:      o valor a receber
 * - onReceive: marca como recebido
 * - onUndo:    volta para pendente
 * - onDelete:  remove o item
 */
export default function ReceivableItem({ item, onReceive, onUndo, onDelete }) {
  const status = getReceivableStatus(item)
  const style = STATUS_STYLE[status]
  const received = status === 'received'
  const initials = item.from.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

  return (
    <li className="group flex items-center gap-3 rounded-2xl px-2 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <div className="relative">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 text-xs font-bold text-slate-600 dark:from-slate-700 dark:to-slate-800 dark:text-slate-200">
          {initials || '?'}
        </div>
        <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 ${style.dot}`} />
      </div>

      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-semibold ${received ? 'text-slate-400 line-through decoration-slate-300' : ''}`}>
          {item.from}
          {item.total > 1 && <span className="ml-1.5 font-normal text-slate-400">· {item.occurrence}/{item.total}</span>}
        </p>
        <p className="truncate text-xs text-slate-400">
          {[item.description, item.category, item.method].filter(Boolean).join(' · ')}
        </p>
        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}>
          {received ? `Recebido em ${formatDateBR(item.receivedAt)}` : `${describeDue(item)} · ${formatDateBR(item.dueDate)}`}
        </span>
      </div>

      <div className="flex flex-col items-end gap-1.5">
        <span className={`tabular text-sm font-bold ${received ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
          {formatCurrency(item.amount)}
        </span>
        {received ? (
          <button onClick={() => onUndo(item)} className="text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            Desfazer
          </button>
        ) : (
          <button onClick={() => onReceive(item)} className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm shadow-emerald-500/30 transition hover:bg-emerald-600 active:scale-95">
            ✓ Recebi
          </button>
        )}
      </div>

      <button onClick={() => onDelete(item)} className="delete-btn" aria-label={`Excluir valor de ${item.from}`} title="Excluir">
        ✕
      </button>
    </li>
  )
}
