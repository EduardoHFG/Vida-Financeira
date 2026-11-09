import { describeDue, getBillStatus } from '../../utils/bills'
import { formatDateBR } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'

const STATUS_STYLE = {
  done: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  overdue: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  today: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  pending: { dot: 'bg-indigo-500', badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
}

/** Uma linha de conta a pagar/receber. */
export default function BillItem({ item, config, onDone, onUndo, onEdit, onDelete }) {
  const status = getBillStatus(item)
  const style = STATUS_STYLE[status]
  const done = status === 'done'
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
        <p className={`truncate text-sm font-semibold ${done ? 'text-slate-400 line-through decoration-slate-300' : ''}`}>
          {item.from}
          {item.total > 1 && <span className="ml-1.5 font-normal text-slate-400">· {item.occurrence}/{item.total}</span>}
        </p>
        <p className="truncate text-xs text-slate-400">
          {[item.description, item.category, item.method].filter(Boolean).join(' · ')}
        </p>
        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}>
          {done ? `${config.doneLabel} em ${formatDateBR(item.doneAt)}` : `${describeDue(item)} · ${formatDateBR(item.dueDate)}`}
        </span>
      </div>

      <div className="flex flex-col items-end gap-1.5">
        <span className="tabular text-sm font-bold">{formatCurrency(item.amount)}</span>
        {done ? (
          <button onClick={() => onUndo(item)} className="text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            Desfazer
          </button>
        ) : (
          <button onClick={() => onDone(item)} className="whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95">
            {config.doneAction}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-0.5">
        <button onClick={() => onEdit(item)} className="edit-btn" aria-label={`Editar ${item.from}`} title="Editar">✎</button>
        <button onClick={() => onDelete(item)} className="delete-btn" aria-label={`Excluir ${item.from}`} title="Excluir">✕</button>
      </div>
    </li>
  )
}
