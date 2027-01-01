import { useMemo, useState } from 'react'
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useThemeColors } from '../../hooks/useThemeColors'
import { formatDateBR } from '../../utils/dates'
import { formatCurrency, formatPercent } from '../../utils/finance'
import { historyOf, investmentTimeline, timelineSummary } from '../../utils/investments'
import { ChartEmpty, ChartLegend, TooltipBox, niceAxis } from './ChartParts'
import ChartSettings, { useChartType } from './ChartSettings'
import SlidingPill from '../ui/SlidingPill'

const DAY = 86_400_000
const signed = (v) => `${v >= 0 ? '+' : '−'} ${formatCurrency(Math.abs(v))}`
const dayMonth = (time) => new Date(time).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

/** Visões do gráfico: o rendimento (aportes não contam) ou o valor total com o aportado. */
const VIEWS = [
  { value: 'gain', label: 'Rendimento' },
  { value: 'value', label: 'Valor total' },
]

/** No máximo 5 datas no eixo, sempre em dias que têm atualização. */
function axisTicks(points) {
  if (points.length <= 5) return points.map((p) => p.time)
  return [0, 1, 2, 3, 4].map((k) => points[Math.round((k * (points.length - 1)) / 4)].time)
}

/**
 * Eixo de valores com números redondos, perto dos dados para o crescimento de cada dia aparecer
 * (só passa para baixo do zero se algum valor for negativo).
 */
function valueAxis(points, keys) {
  const values = points.flatMap((p) => keys.map((k) => p[k]))
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = max > min ? (max - min) * 0.08 : Math.max(Math.abs(max) * 0.02, 1)
  const axis = niceAxis(min >= 0 ? Math.max(0, min - pad) : min - pad, max + pad, 3)
  return { ...axis, decimals: axis.step >= 10 ? 0 : 2 }
}

/** Texto embaixo da data em cada atualização da lista. */
function describeUpdate(point, index) {
  if (index === 0) return 'Primeiro registro'
  const parts = [plural(point.days, 'dia depois', 'dias depois')]
  if (point.contributed > 0) parts.push(`aporte de ${formatCurrency(point.contributed)}`)
  if (point.contributed < 0) parts.push(`retirada de ${formatCurrency(-point.contributed)}`)
  return parts.join(' · ')
}

/**
 * Evolução de um investimento, dia a dia, a partir das atualizações de valor e dos aportes.
 * - Rendimento: quanto o dinheiro já rendeu (sem contar o que você colocou).
 * - Valor total: quanto vale (linha cheia) e quanto foi aportado (tracejada).
 */
export default function InvestmentDetail({ investment }) {
  const colors = useThemeColors('investmentDetail')
  const type = useChartType('investmentDetail')
  const reduced = useReducedMotion()
  const [view, setView] = useState('gain')
  const points = useMemo(() => investmentTimeline(historyOf(investment)), [investment])
  const summary = timelineSummary(points)

  if (!summary) {
    return (
      <div className="panel relative h-48">
        <ChartEmpty message="Atualize o valor deste investimento para começar o gráfico." />
      </div>
    )
  }

  const { first, last, days, earned, perDay } = summary
  const single = points.length === 1
  const showGain = view === 'gain'
  const axis = valueAxis(points, showGain ? ['gain'] : ['invested', 'current'])
  const lineColor = showGain && last.gain < 0 ? colors.expense : colors.invest

  const renderTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload
    const index = points.indexOf(point)
    return (
      <TooltipBox
        title={formatDateBR(point.date)}
        rows={[
          { name: 'Rendimento', value: `${signed(point.gain)} (${formatPercent(point.percent)})`, color: point.gain >= 0 ? colors.invest : colors.expense },
          { name: 'Vale', value: formatCurrency(point.current), color: colors.invest },
          { name: 'Aportado', value: formatCurrency(point.invested), color: colors.axis },
        ]}
        footer={
          index > 0 && (
            <p className="mt-2 border-t border-ink/10 pt-2 text-ink/75">
              Rendeu <strong className="tabular text-ink">{signed(point.change)}</strong> desde {dayMonth(points[index - 1].time)}
            </p>
          )
        }
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="stat-grid sm:[--stat:28%]">
        <div className="stat">
          <p className="stat-label">Vale hoje</p>
          <p className="stat-value">{formatCurrency(last.current)}</p>
          <p className={`tabular text-sm font-semibold ${last.gain >= 0 ? 'text-info' : 'text-loss'}`}>
            {signed(last.gain)} ({formatPercent(last.percent)})
          </p>
        </div>
        <div className="stat">
          <p className="stat-label">Desde {dayMonth(first.time)}</p>
          <p className={`stat-value ${single ? '' : earned >= 0 ? 'text-info' : 'text-loss'}`}>{single ? '—' : signed(earned)}</p>
          <p className="text-sm text-muted">{single ? 'primeiro registro' : `em ${plural(days, 'dia', 'dias')}`}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Média por dia</p>
          <p className="stat-value">{days > 0 ? signed(perDay) : '—'}</p>
          <p className="text-sm text-muted">{plural(points.length, 'atualização', 'atualizações')}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="segmented" role="group" aria-label="O que mostrar no gráfico">
          <SlidingPill />
          {VIEWS.map((v) => (
            <button key={v.value} type="button" aria-pressed={view === v.value} onClick={() => setView(v.value)}>
              {v.label}
            </button>
          ))}
        </div>
        <ChartSettings id="investmentDetail" />
      </div>

      <div className="panel relative">
        <div
          className="h-[240px] sm:h-[300px]"
          role="img"
          aria-label={
            showGain
              ? `Gráfico do rendimento de ${investment.name}: ${signed(first.gain)} em ${formatDateBR(first.date)} e ${signed(last.gain)} em ${formatDateBR(last.date)}`
              : `Gráfico do valor de ${investment.name}: ${formatCurrency(first.current)} em ${formatDateBR(first.date)} e ${formatCurrency(last.current)} em ${formatDateBR(last.date)}`
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={points} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="investment-detail-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={lineColor} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={colors.grid} />
              <XAxis
                dataKey="time"
                type="number"
                scale="time"
                domain={single ? [first.time - DAY, first.time + DAY] : ['dataMin', 'dataMax']}
                ticks={axisTicks(points)}
                tickFormatter={dayMonth}
                tick={{ fill: colors.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                padding={{ left: 8, right: 8 }}
              />
              <YAxis
                domain={axis.domain}
                ticks={axis.ticks}
                tickFormatter={(v) => v.toLocaleString('pt-BR', { maximumFractionDigits: axis.decimals })}
                tick={{ fill: colors.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              {showGain && axis.domain[0] < 0 && <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1.5} />}
              <Tooltip content={renderTooltip} cursor={{ stroke: colors.zero, strokeDasharray: '4 4' }} />
              {!showGain && (
                <Line dataKey="invested" type="stepAfter" stroke={colors.axis} strokeWidth={1.5} strokeDasharray="5 5" dot={false} activeDot={false} isAnimationActive={false} />
              )}
              {type === 'bar' ? (
                <Bar key={view} dataKey={showGain ? 'gain' : 'current'} fill={lineColor} radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={!reduced} animationDuration={600} />
              ) : type === 'area' ? (
                <Area
                  key={view}
                  dataKey={showGain ? 'gain' : 'current'}
                  type="monotone"
                  stroke={lineColor}
                  strokeWidth={2.5}
                  fill="url(#investment-detail-fill)"
                  dot={points.length <= 60 ? { r: 3.5, fill: lineColor, strokeWidth: 0 } : false}
                  activeDot={{ r: 6, fill: lineColor, stroke: colors.panel, strokeWidth: 2 }}
                  isAnimationActive={!reduced}
                  animationDuration={600}
                />
              ) : (
                <Line
                  key={view + type}
                  dataKey={showGain ? 'gain' : 'current'}
                  type="monotone"
                  stroke={type === 'dots' ? 'transparent' : lineColor}
                  strokeWidth={2.5}
                  dot={type === 'dots' || points.length <= 60 ? { r: type === 'dots' ? 5 : 3.5, fill: lineColor, strokeWidth: 0 } : false}
                  activeDot={{ r: 7, fill: lineColor, stroke: colors.panel, strokeWidth: 2 }}
                  isAnimationActive={!reduced}
                  animationDuration={600}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <ChartLegend
        items={
          showGain
            ? [{ name: 'Quanto já rendeu (sem contar os aportes)', color: lineColor }]
            : [
                { name: 'Quanto vale', color: colors.invest },
                { name: 'Quanto foi aportado', color: colors.axis },
              ]
        }
      />

      {single && (
        <p className="tile rounded-3xl p-4 text-sm text-ink/75">
          O gráfico começa aqui. Toda vez que você usar <strong className="text-ink">Valor atual</strong> ou <strong className="text-ink">+ Aporte</strong>, entra um
          novo ponto (um por dia).
        </p>
      )}

      <section aria-labelledby="investment-updates-title">
        <h3 id="investment-updates-title" className="mb-1 text-base font-semibold">
          Atualizações
        </h3>
        <ol className="divide-y divide-ink/10">
          {points
            .map((point, index) => (
              <li key={point.date} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{formatDateBR(point.date)}</p>
                  <p className="text-sm text-muted">{describeUpdate(point, index)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular font-semibold">{formatCurrency(point.current)}</p>
                  {index > 0 && <p className={`tabular text-sm font-semibold ${point.change >= 0 ? 'text-info' : 'text-loss'}`}>{signed(point.change)}</p>}
                </div>
              </li>
            ))
            .reverse()}
        </ol>
      </section>
    </div>
  )
}
