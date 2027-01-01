import { AnimatePresence, m } from 'motion/react'
import {
  Briefcase,
  Car,
  CreditCard,
  Gamepad2,
  GraduationCap,
  Handshake,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Package,
  Pencil,
  Receipt,
  Tag,
  Trash2,
  TrendingUp,
  Undo2,
  Utensils,
} from 'lucide-react'
import { formatDateBR, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { itemMotion } from '../ui/motion'

/** Ícone por categoria (deixa a lista mais fácil de ler de relance). */
export const CATEGORY_ICONS = {
  Salário: Briefcase,
  Freelance: Laptop,
  Venda: Tag,
  Aluguel: House,
  Reembolso: Undo2,
  Empréstimo: Handshake,
  Investimentos: TrendingUp,
  Moradia: House,
  Contas: Receipt,
  Cartão: CreditCard,
  Alimentação: Utensils,
  Transporte: Car,
  Lazer: Gamepad2,
  Saúde: HeartPulse,
  Educação: GraduationCap,
  Impostos: Landmark,
}

/** Etiqueta que indica se a ocorrência é fixa mensal, uma parcela ou ainda prevista. */
function Badges({ item }) {
  return (
    <>
      {item.recurrence === 'weekly' && <span className="badge bg-ink/10 text-ink/75">Semanal</span>}
      {item.recurrence === 'monthly' && <span className="badge bg-ink/10 text-ink/75">Mensal</span>}
      {item.recurrence === 'installments' && (
        <span className="badge bg-ink/10 text-ink/75">
          {item.occurrence}/{item.total}
        </span>
      )}
      {item.date > toISODate(new Date()) && <span className="badge bg-warn/15 text-warn">Prevista</span>}
    </>
  )
}

/**
 * Lista de ocorrências (já expandidas pelo componente pai), com entrada e saída animadas.
 *
 * Props:
 * - transactions: ocorrências ordenadas (cada uma tem `occurrence` e `total`)
 * - onEdit:       abre a edição do lançamento
 * - onDelete:     remove o LANÇAMENTO inteiro (todas as ocorrências dele)
 */
export default function TransactionList({ transactions, onEdit, onDelete }) {
  if (transactions.length === 0) {
    return <p className="empty">Nenhuma transação registrada ainda. Use “Novo lançamento” para começar.</p>
  }

  return (
    <ul className="-mx-2">
      <AnimatePresence initial={false}>
        {transactions.map((t) => {
          const isIncome = t.type === 'income'
          const isRecurring = (t.recurrence ?? 'once') !== 'once'
          const Icon = CATEGORY_ICONS[t.category] ?? Package
          return (
            // A chave inclui a ocorrência, pois o mesmo lançamento aparece várias vezes.
            <m.li key={`${t.id}-${t.occurrence}`} {...itemMotion} className="list-row group flex items-start gap-2.5 px-2 py-2.5 sm:gap-3">
              <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11 sm:rounded-2xl ${isIncome ? 'bg-data-in/15 text-gain' : 'bg-data-out/15 text-loss'}`} aria-hidden="true">
                <Icon size={20} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className="min-w-0 flex-1 basis-32 text-base font-medium leading-snug">{t.description || t.category}</p>
                  <span className={`tabular ml-auto shrink-0 whitespace-nowrap text-base font-semibold ${isIncome ? 'text-gain' : 'text-loss'}`}>
                    {isIncome ? '+' : '−'} {formatCurrency(t.amount)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                    <span>
                      {t.category} · {formatDateBR(t.date)}
                    </span>
                    <Badges item={t} />
                  </div>
                  <div className="-mr-1.5 flex shrink-0 items-center">
                    <button onClick={() => onEdit(t)} className="edit-btn h-10 w-10" aria-label={`Editar ${t.description || t.category}`} title="Editar">
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => onDelete(t.id)}
                      className="delete-btn h-10 w-10"
                      aria-label={`Excluir ${t.description || t.category}`}
                      title={isRecurring ? 'Excluir (remove todas as ocorrências)' : 'Excluir'}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </m.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}
