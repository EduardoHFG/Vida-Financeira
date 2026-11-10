import { QUICK_AMOUNTS } from '../../constants'
import { LIMITS } from '../../utils/validation'

/**
 * Atalhos de valor: clicar em "+R$ 100" soma ao campo de valor.
 *
 * Props:
 * - value:    valor atual do campo (texto, ex.: "12.50")
 * - onChange: recebe o novo valor (texto)
 */
export default function QuickAmounts({ value, onChange }) {
  const add = (amount) => onChange(Math.min((Number(value) || 0) + amount, LIMITS.maxAmount).toFixed(2))

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Valores rápidos">
      {QUICK_AMOUNTS.map((amount) => (
        <button key={amount} type="button" className="chip" onClick={() => add(amount)} aria-label={`Somar ${amount} reais`}>
          +R$ {amount.toLocaleString('pt-BR')}
        </button>
      ))}
      {Number(value) > 0 && (
        <button type="button" className="btn-ghost min-h-9" onClick={() => onChange('')}>
          Limpar
        </button>
      )}
    </div>
  )
}
