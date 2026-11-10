/**
 * Checkbox com animação de marcação. O input real continua no lugar
 * (só fica invisível), então teclado e leitores de tela funcionam normalmente.
 * A área de toque tem 44 px.
 */
export default function Checkbox({ checked, onChange, label, disabled = false, title }) {
  return (
    <label className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`} title={title}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} disabled={disabled} aria-label={label} />
      <span className="check-box" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="h-4 w-4">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    </label>
  )
}
