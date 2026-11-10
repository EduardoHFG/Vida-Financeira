import { forwardRef } from 'react'

const MAX_DIGITS = 11 // até R$ 999.999.999,99

/**
 * Campo de valor com máscara de moeda (estilo app de banco: digitar 1234 vira 12,34).
 * `value` e `onChange` usam texto com ponto decimal ("12.34") ou '' quando vazio,
 * o mesmo formato que os formulários já usavam.
 */
const MoneyInput = forwardRef(function MoneyInput({ value, onChange, invalid, className = '', ...rest }, ref) {
  const display =
    value === '' || value == null || !Number.isFinite(Number(value))
      ? ''
      : Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const handleChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS)
    onChange(digits ? (Number(digits) / 100).toFixed(2) : '')
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-medium text-muted" aria-hidden="true">
        R$
      </span>
      <input
        ref={ref}
        className={`input tabular pl-12 text-lg font-semibold ${className}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={display}
        onChange={handleChange}
        aria-invalid={invalid || undefined}
        {...rest}
      />
    </div>
  )
})

export default MoneyInput
