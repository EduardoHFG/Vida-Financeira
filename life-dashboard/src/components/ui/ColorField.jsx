import { Check, RotateCcw } from 'lucide-react'
import { SWATCHES } from '../../utils/appearance'

/**
 * Escolha de uma cor: sugestões rápidas, qualquer cor no seletor do aparelho
 * e "Padrão" para voltar à cor original.
 *
 * Props:
 * - label, value ('#rrggbb' ou vazio = padrão), fallback (cor mostrada quando é padrão)
 * - onChange(hex | null)
 */
export default function ColorField({ id, label, value, fallback, onChange }) {
  const current = value || fallback
  return (
    <fieldset className="space-y-2">
      <legend className="label flex w-full items-center justify-between gap-2">
        <span>{label}</span>
        {value && (
          <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink" onClick={() => onChange(null)}>
            <RotateCcw size={14} aria-hidden="true" />
            Padrão
          </button>
        )}
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        {SWATCHES.map((hex) => {
          const selected = value?.toLowerCase() === hex
          return (
            <button
              key={hex}
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border-2 transition duration-200 ease-soft active:scale-90"
              style={{ background: hex, borderColor: selected ? 'rgb(var(--ink))' : 'transparent' }}
              aria-label={`Usar a cor ${hex}`}
              aria-pressed={selected}
              onClick={() => onChange(hex)}
            >
              {selected && <Check size={16} style={{ color: '#000', mixBlendMode: 'difference' }} aria-hidden="true" />}
            </button>
          )
        })}
        <label className="relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-ink/20" title="Escolher outra cor">
          <span className="absolute inset-0" style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} aria-hidden="true" />
          <input id={id} type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={current || '#ffd020'} onChange={(e) => onChange(e.target.value)} aria-label={`${label}: escolher outra cor`} />
        </label>
        <span className="ml-1 inline-flex items-center gap-2 text-sm text-muted">
          <span className="h-5 w-5 rounded-md border border-ink/20" style={{ background: current }} aria-hidden="true" />
          {value ? value.toUpperCase() : 'Padrão'}
        </span>
      </div>
    </fieldset>
  )
}
