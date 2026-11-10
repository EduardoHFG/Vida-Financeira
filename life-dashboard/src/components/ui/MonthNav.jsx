import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, formatMonthLabel, startOfMonth } from '../../utils/dates'

/** Seletor de mês: ‹ novembro de 2026 ›. `value` e `onChange` usam Date. */
export default function MonthNav({ value, onChange }) {
  const go = (delta) => onChange(addMonths(startOfMonth(value), delta))

  return (
    <div className="flex items-center gap-1">
      <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Mês anterior">
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <span className="min-w-40 text-center text-base font-semibold first-letter:uppercase" aria-live="polite">
        {formatMonthLabel(value)}
      </span>
      <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Próximo mês">
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  )
}
