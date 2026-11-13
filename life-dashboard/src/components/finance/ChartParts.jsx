/** Valores curtos no eixo Y: 1500 -> "1,5 mil". */
export const compactNumber = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/** Amostra de cor da legenda: cheia (realizado) ou hachurada (previsto). */
export function Swatch({ color, hatched = false }) {
  return (
    <span
      className="inline-block h-3.5 w-3.5 shrink-0 rounded-[4px]"
      style={
        hatched
          ? { border: `2px solid ${color}`, backgroundImage: `repeating-linear-gradient(135deg, ${color} 0 2px, transparent 2px 5px)` }
          : { background: color }
      }
      aria-hidden="true"
    />
  )
}

/** Legenda sempre visível, fora do SVG, em texto legível. */
export function ChartLegend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink/75">
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-2">
          <Swatch color={item.color} hatched={item.hatched} />
          {item.name}
        </li>
      ))}
    </ul>
  )
}

/** Hachura usada nas barras de valores previstos (definida dentro do SVG do gráfico). */
export function HatchPattern({ id, color }) {
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" fill={color} fillOpacity="0.28" />
      <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="3" />
    </pattern>
  )
}

/** Caixa do tooltip: fundo sólido, texto grande e valores formatados. */
export function TooltipBox({ title, rows, footer }) {
  return (
    <div className="min-w-48 rounded-2xl px-4 py-3 text-sm text-ink" style={{ background: 'var(--panel-solid)', boxShadow: 'inset 0 0 24px var(--glow), 0 16px 40px -16px rgb(0 0 0 / .6)' }}>
      <p className="mb-2 text-base font-semibold">{title}</p>
      {rows.length === 0 ? (
        <p className="text-muted">Sem movimento</p>
      ) : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-2 text-ink/75">
                <Swatch color={row.color} hatched={row.hatched} />
                {row.name}
              </span>
              <span className="tabular font-semibold">{row.value}</span>
            </li>
          ))}
        </ul>
      )}
      {footer}
    </div>
  )
}

/** Mensagem dentro do painel quando não há dados. */
export function ChartEmpty({ message, actionLabel, onAction }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center">
      <div>
        <p className="text-base font-medium">{message}</p>
        {onAction && (
          <button className="btn-outline mt-4" onClick={onAction}>
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}

/** Passo "redondo" do eixo (1, 2, 2,5 ou 5 vezes uma potência de 10). */
function niceStep(raw) {
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const r = raw / magnitude
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * magnitude
}

/**
 * Eixo com números redondos que cobre de `min` a `max` em cerca de `intervals` partes.
 * Devolve { domain, ticks, step } para passar ao YAxis (domain e ticks).
 */
export function niceAxis(min, max, intervals = 4) {
  if (max <= min) max = min + Math.max(Math.abs(min) * 0.02, 1)
  const step = niceStep((max - min) / intervals)
  const ticks = []
  for (let k = Math.floor(min / step); k <= Math.ceil(max / step); k++) ticks.push(Number((k * step).toPrecision(12)))
  return { domain: [ticks[0], ticks.at(-1)], ticks, step }
}
