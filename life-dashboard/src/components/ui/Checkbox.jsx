import { useState } from 'react'

/** Ângulos dos risquinhos que saltam da caixa ao concluir. */
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315]

/**
 * Checkbox com animação de marcação. O input real continua no lugar
 * (só fica invisível), então teclado e leitores de tela funcionam normalmente.
 * A área de toque tem 44 px. As faíscas só aparecem quando a pessoa marca, não ao abrir a tela.
 */
export default function Checkbox({ checked, onChange, label, disabled = false, title }) {
  const [burst, setBurst] = useState(0)

  return (
    <label className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`} title={title}>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(event) => {
          if (!checked) setBurst((n) => n + 1)
          onChange(event)
        }}
        disabled={disabled}
        aria-label={label}
      />
      <span className={`check-box ${checked && burst ? 'check-pop' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 16 16" className="h-4 w-4">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
      {checked && burst > 0 && (
        <span key={burst} className="sparks" aria-hidden="true">
          {SPARKS.map((angle) => (
            <i key={angle} style={{ '--angle': `${angle}deg` }} />
          ))}
        </span>
      )}
    </label>
  )
}
