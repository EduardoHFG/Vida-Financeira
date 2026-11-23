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

/** dd/mm no ano atual (dd/mm/aaaa nos outros), para caber no celular. */
const shortDate = (iso) => (iso.startsWith(String(new Date().getFullYear())) ? formatDateBR(iso).slice(0, 5) : formatDateBR(iso))

/**
 * Uma linha de conta a pagar/receber (entra e sai com animação).
 * Linha 1: nome e valor. Linha 2: vencimento e detalhes. Linha 3: situação e ações.
 * No celular a inicial some para o nome e o valor caberem inteiros.
 * `compact`: dentro do grupo de uma pessoa (o nome já aparece em cima), mostra a parcela no lugar do nome.
 */
export default function BillItem({ item, config, onDone, onUndo, onEdit, onDelete, compact = false }) {
  const status = getBillStatus(item)
  const style = STATUS_STYLE[status]
  const done = status === 'done'
  const initials = item.from
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  const details = [done ? null : shortDate(item.dueDate), compact && item.total <= 1 ? null : item.description, item.category, item.method].filter(Boolean).join(' · ')
  const heading = compact ? (item.total > 1 ? `Parcela ${item.occurrence}/${item.total}` : item.description || `Vence ${shortDate(item.dueDate)}`) : item.from
  const situation = done ? `${config.doneLabel} em ${shortDate(item.doneAt)}` : describeDue(item)

  return (
    <m.li {...itemMotion} className="list-row group flex gap-3 px-2 py-3">
      <div className={`relative hidden shrink-0 self-start ${compact ? '' : 'sm:block'}`} aria-hidden="true">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/10 text-sm font-bold text-ink/75">{initials || '?'}</div>
        <span className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-canvas ${style.dot}`} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={`truncate text-base font-semibold ${done ? 'text-muted line-through' : ''}`}>
            {heading}
            {!compact && item.total > 1 && (
              <span className="ml-1.5 font-normal text-muted">
                · {item.occurrence}/{item.total}
              </span>
            )}
          </p>
          <span className="tabular shrink-0 whitespace-nowrap text-base font-semibold">{formatCurrency(item.amount)}</span>
        </div>
        {details && <p className="truncate text-sm text-muted">{details}</p>}

        <div className="mt-2 flex items-center gap-1.5">
          <span className={`badge min-w-0 ${style.badge}`} title={situation}>
            <span className="truncate">{situation}</span>
          </span>
          <div className="ml-auto flex shrink-0 items-center">
            {done ? (
              <button onClick={() => onUndo(item)} className="btn-ghost min-h-9 gap-1 px-2.5 text-xs">
                <Undo2 size={14} aria-hidden="true" />
                Desfazer
              </button>
            ) : (
              <button onClick={() => onDone(item)} className="inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full bg-ink px-3 text-xs font-semibold text-canvas transition duration-200 ease-soft hover:bg-ink/85 active:scale-95">
                <Check size={14} aria-hidden="true" />
                {config.doneAction}
              </button>
            )}
            <button onClick={() => onEdit(item)} className="edit-btn ml-1 h-10 w-10" aria-label={`Editar ${item.from}`} title="Editar">
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button onClick={() => onDelete(item)} className="delete-btn h-10 w-10" aria-label={`Excluir ${item.from}`} title="Excluir">
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </m.li>
  )
}
