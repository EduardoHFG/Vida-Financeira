import { ImagePlus, Paintbrush, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useThemeColors } from '../../hooks/useThemeColors'
import { fileToBackground } from '../../lib/image'
import { useAppearanceStore } from '../../store/useAppearanceStore'
import { toast } from '../../store/useToastStore'
import { CHARTS, CHART_TYPE_LABELS, COLOR_LABELS, MAX_BACKGROUND_LENGTH, chartType } from '../../utils/appearance'
import ChartSettings from '../finance/ChartSettings'
import ColorField from '../ui/ColorField'

/** rgb(1 2 3 / 1) -> '#010203' */
const toHex = (rgb) => `#${rgb.match(/\d+/g).slice(0, 3).map((c) => Number(c).toString(16).padStart(2, '0')).join('')}`

/** Lê a cor de destaque do tema atual (para mostrar no seletor quando está no padrão). */
const themeAccent = () => `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()})`

function Slider({ id, label, value, min, max, onChange, hint }) {
  return (
    <div>
      <label className="label flex justify-between" htmlFor={id}>
        <span>{label}</span>
        <span className="tabular text-muted">{hint}</span>
      </label>
      <input id={id} type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-highlight" />
    </div>
  )
}

/** Personalização do site: foto de fundo fosca, cores e o tipo/cores de cada gráfico. */
export default function AppearanceCard() {
  const { photo, blur, dim, colors, charts, setPhoto, setFrost, setColor, resetAll } = useAppearanceStore()
  const site = useThemeColors()
  const fileRef = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      setPhoto(await fileToBackground(file, MAX_BACKGROUND_LENGTH))
      toast('Foto de fundo aplicada')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const fallback = { accent: toHex(themeAccent()), income: toHex(site.income), expense: toHex(site.expense), invest: toHex(site.invest) }

  return (
    <section className="card space-y-6 lg:col-span-2" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="card-title">
        <span className="icon-badge">
          <Paintbrush size={20} aria-hidden="true" />
        </span>
        Aparência
      </h2>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fundo */}
        <div className="stat space-y-4">
          <p className="text-base font-semibold">Foto de fundo</p>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="h-20 w-32 shrink-0 overflow-hidden rounded-2xl border border-ink/15 bg-ink/10 bg-cover bg-center"
              style={photo ? { backgroundImage: `url("${photo}")`, filter: `blur(${Math.min(blur, 12) / 3}px)` } : undefined}
              aria-hidden="true"
            />
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => fileRef.current?.click()} disabled={busy}>
                <ImagePlus size={18} aria-hidden="true" />
                {busy ? 'Preparando…' : photo ? 'Trocar foto' : 'Escolher foto'}
              </button>
              {photo && (
                <button className="btn-ghost" onClick={() => setPhoto('')}>
                  <Trash2 size={16} aria-hidden="true" />
                  Remover
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={choosePhoto} tabIndex={-1} aria-hidden="true" />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          {photo && (
            <>
              <Slider id="bg-blur" label="Quanto fica fosca" value={blur} min={0} max={40} onChange={(v) => setFrost({ blur: v })} hint={blur === 0 ? 'nítida' : `${blur}`} />
              <Slider id="bg-dim" label="Quanto escurece (deixa o texto legível)" value={dim} min={0} max={85} onChange={(v) => setFrost({ dim: v })} hint={`${dim}%`} />
            </>
          )}
          <p className="text-sm text-ink/75">A foto fica só neste aparelho. As cores e os gráficos vão junto com a sua conta.</p>
        </div>

        {/* Cores */}
        <div className="stat space-y-5">
          <p className="text-base font-semibold">Cores do site</p>
          {Object.entries(COLOR_LABELS).map(([key, label]) => (
            <ColorField key={key} id={`site-${key}`} label={label} value={colors[key]} fallback={fallback[key]} onChange={(hex) => setColor(key, hex)} />
          ))}
        </div>
      </div>

      {/* Gráficos */}
      <div className="stat space-y-3">
        <p className="text-base font-semibold">Gráficos</p>
        <ul className="divide-y divide-ink/10">
          {Object.entries(CHARTS).map(([id, chart]) => (
            <li key={id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-medium">{chart.label}</p>
                <p className="text-sm text-muted">
                  {CHART_TYPE_LABELS[chartType(charts, id)]}
                  {charts[id]?.colors && Object.keys(charts[id].colors).length > 0 ? ' · cores próprias' : ''}
                </p>
              </div>
              <ChartSettings id={id} />
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink/75">Também dá para mudar direto em cada gráfico, no botão de paleta.</p>
      </div>

      <div className="flex justify-end">
        <button
          className="btn-ghost"
          onClick={() => {
            if (confirm('Voltar o fundo, as cores e os gráficos ao padrão?')) {
              resetAll()
              toast('Aparência restaurada')
            }
          }}
        >
          Restaurar tudo ao padrão
        </button>
      </div>
    </section>
  )
}
