import { addMonths, formatMonthLabel, startOfMonth } from '../../utils/dates'

/** Seletor de mês: ‹ novembro de 2026 ›. `value` e `onChange` usam Date. */
export default function MonthNav({ value, onChange }) {
  const go = (delta) => onChange(addMonths(startOfMonth(value), delta))
  const arrow = 'grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800'

  return (
    <div className="flex items-center gap-1">
      <button type="button" className={arrow} onClick={() => go(-1)} aria-label="Mês anterior">‹</button>
      <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase">{formatMonthLabel(value)}</span>
      <button type="button" className={arrow} onClick={() => go(1)} aria-label="Próximo mês">›</button>
    </div>
  )
}
