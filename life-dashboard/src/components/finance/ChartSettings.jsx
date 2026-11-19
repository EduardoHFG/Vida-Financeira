import { ChartArea, ChartColumn, ChartLine, ChartPie, ChartScatter, Palette } from 'lucide-react'
import { useState } from 'react'
import { useThemeColors } from '../../hooks/useThemeColors'
import { useAppearanceStore } from '../../store/useAppearanceStore'
import { CHARTS, CHART_TYPE_LABELS, COLOR_LABELS, chartType } from '../../utils/appearance'
import ColorField from '../ui/ColorField'
import Modal from '../ui/Modal'

export const CHART_TYPE_ICONS = { bar: ChartColumn, line: ChartLine, area: ChartArea, dots: ChartScatter, pie: ChartPie }

/** Tipo escolhido para o gráfico (barras, linha, pizza...). */
export const useChartType = (id) => useAppearanceStore((s) => chartType(s.charts, id))

/** rgb(1 2 3 / 1) -> '#010203' (para mostrar a cor atual no seletor). */
function toHex(rgb) {
  const [r, g, b] = rgb.match(/\d+/g).map(Number)
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/** Botão "Personalizar" de um gráfico: abre a escolha do tipo e das cores daquele gráfico. */
export default function ChartSettings({ id }) {
  const [open, setOpen] = useState(false)
  const chart = CHARTS[id]
  const type = useChartType(id)
  const saved = useAppearanceStore((s) => s.charts[id])
  const { setChartType, setChartColor, resetChart } = useAppearanceStore()
  const site = useThemeColors() // cores do site, para mostrar o que vale quando o gráfico usa o padrão

  return (
    <>
      <button className="icon-btn h-10 w-10" title="Personalizar gráfico" aria-label={`Personalizar o gráfico ${chart.label}`} onClick={() => setOpen(true)}>
        <Palette size={18} aria-hidden="true" />
      </button>
      {open && (
        <Modal title={`Gráfico: ${chart.label}`} onClose={() => setOpen(false)}>
          <div className="space-y-6">
            <fieldset>
              <legend className="label">Tipo de gráfico</legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {chart.types.map((t) => {
                  const Icon = CHART_TYPE_ICONS[t]
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={type === t}
                      onClick={() => setChartType(id, t)}
                      className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-sm font-medium transition duration-200 ease-soft active:scale-95 ${
                        type === t ? 'border-ink/60 bg-ink/10' : 'border-ink/15 hover:bg-ink/[.06]'
                      }`}
                    >
                      <Icon size={24} aria-hidden="true" />
                      {CHART_TYPE_LABELS[t]}
                    </button>
                  )
                })}
              </div>
            </fieldset>

            {chart.colors.map((key) => (
              <ColorField
                key={key}
                id={`chart-${id}-${key}`}
                label={`Cor: ${COLOR_LABELS[key]}`}
                value={saved?.colors?.[key]}
                fallback={toHex(site[key])}
                onChange={(hex) => setChartColor(id, key, hex)}
              />
            ))}
            <p className="text-sm text-muted">Sem cor própria, o gráfico usa as cores do site (Conta → Aparência).</p>

            <div className="flex flex-wrap justify-end gap-2">
              <button className="btn-ghost" onClick={() => resetChart(id)}>
                Restaurar padrão
              </button>
              <button className="btn-primary" onClick={() => setOpen(false)}>
                Pronto
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
