import { m } from 'motion/react'
import { Check, Pencil, Trash2, Undo2 } from 'lucide-react'
import { describeDue, getBillStatus } from '../../utils/bills'
import { formatDateBR } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { itemMotion } from '../ui/motion'

const STATUS_STYLE = {
  done: { dot: 'bg-data-in', badge: 'bg-data-in/15 text-gain' },
  overdue: { dot: 'bg-data-out', badge: 'bg-data-out/15 text-loss' },
  today: { dot: 'bg-warn', badge: 'bg-warn/15 text-warn' },
  pending: { dot: 'bg-ink/50', badge: 'bg-ink/10 text-ink/75' },
}

/** Uma linha de conta a pagar/receber (entra e sai com animação). */
export default function BillItem({ item, config, onDone, onUndo, onEdit, onDelete }) {
  const status = getBillStatus(item)
  const style = STATUS_STYLE[status]
  const done = status === 'done'
  const initials = item.from
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

  return (
    <m.li {...itemMotion} className="list-row group flex items-center gap-3 px-2 py-3">
      <div className="relative shrink-0" aria-hidden="true">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/10 text-sm font-bold text-ink/75">{initials || '?'}</div>
        <span className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-canvas ${style.dot}`} />
      </div>

      <div className="min-w-0 flex-1">
        <p className={`truncate text-base font-semibold ${done ? 'text-muted line-through' : ''}`}>
          {item.from}
          {item.total > 1 && (
            <span className="ml-1.5 font-normal text-muted">
              · {item.occurrence}/{item.total}
            </span>
          )}
        </p>
        <p className="truncate text-sm text-muted">{[item.description, item.category, item.method].filter(Boolean).join(' · ')}</p>
        <span className={`badge mt-1 ${style.badge}`}>
          {done ? `${config.doneLabel} em ${formatDateBR(item.doneAt)}` : `${describeDue(item)} · ${formatDateBR(item.dueDate)}`}
        </span>
      </div>

      <div className="flex flex-col items-end gap-1.5">
        <span className="tabular whitespace-nowrap text-base font-semibold">{formatCurrency(item.amount)}</span>
        {done ? (
          <button onClick={() => onUndo(item)} className="btn-ghost min-h-9 px-3 text-xs">
            <Undo2 size={14} aria-hidden="true" />
            Desfazer
          </button>
        ) : (
          <button onClick={() => onDone(item)} className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full bg-ink px-3 text-xs font-semibold text-canvas transition duration-200 ease-soft hover:bg-ink/85 active:scale-95">
            <Check size={14} aria-hidden="true" />
            {config.doneAction}
          </button>
        )}
      </div>

      <div className="flex flex-col">
        <button onClick={() => onEdit(item)} className="edit-btn" aria-label={`Editar ${item.from}`} title="Editar">
          <Pencil size={16} aria-hidden="true" />
        </button>
        <button onClick={() => onDelete(item)} className="delete-btn" aria-label={`Excluir ${item.from}`} title="Excluir">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
    </m.li>
  )
}
