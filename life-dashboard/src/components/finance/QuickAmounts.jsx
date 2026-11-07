import { QUICK_AMOUNTS } from '../../constants'
import { formatCurrency } from '../../utils/finance'

/**
 * Atalhos de valor: clicar em "R$ 100" preenche (ou soma, com "+") o campo de valor.
 *
 * Props:
 * - value:    valor atual do campo (string)
 * - onChange: recebe o novo valor (string)
 */
export default function QuickAmounts({ value, onChange }) {
  const add = (amount) => onChange(String((Number(value) || 0) + amount))

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Valores rápidos">
      {QUICK_AMOUNTS.map((amount) => (
        <button key={amount} type="button" className="chip" onClick={() => add(amount)} title={`Somar ${formatCurrency(amount)}`}>
          +{formatCurrency(amount).replace(',00', '')}
        </button>
      ))}
      {Number(value) > 0 && (
        <button type="button" className="chip !border-transparent text-slate-400" onClick={() => onChange('')}>
          Limpar
        </button>
      )}
    </div>
  )
}
