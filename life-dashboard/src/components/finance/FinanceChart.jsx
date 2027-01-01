import { ChartColumn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PERIODS } from '../../constants'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useThemeColors } from '../../hooks/useThemeColors'
import { startOfMonth } from '../../utils/dates'
import { buildChartData, formatCurrency } from '../../utils/finance'
import MonthNav from '../ui/MonthNav'
import { ChartEmpty, ChartLegend, HatchPattern, TooltipBox, compactNumber } from './ChartParts'
import ChartSettings, { useChartType } from './ChartSettings'
import SlidingPill from '../ui/SlidingPill'

/** Rótulo de valor só na barra mais alta de cada série (os "pontos importantes"). */
function PeakLabel({ x, y, width, index, value, peakIndex, color }) {
  if (index !== peakIndex || !value) return null
  return (
    <text x={x + width / 2} y={y - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill={color}>
      {compactNumber.format(value)}
    </text>
  )
}

/**
 * Gráfico de receitas x despesas até o fim do mês escolhido, em card próprio.
 * Barras cheias = já aconteceu; barras hachuradas = previsto (lançamentos futuros e contas pendentes).
 *
 * Props:
 * - transactions: lista completa de transações
 * - bills:        { receivables, payables }
 * - onCreate:     abre o formulário de novo lançamento (estado vazio)
 */
export default function FinanceChart({ transactions, bills, onCreate }) {
  const [period, setPeriod] = useState('day')
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const colors = useThemeColors('finance')
  const type = useChartType('finance')
  const reduced = useReducedMotion()
  const data = useMemo(() => buildChartData(transactions, period, month, bills), [transactions, period, month, bills])

  // Totais do período e índice da barra mais alta de cada lado.
  const totals = useMemo(() => {
    const sum = (key) => data.reduce((s, d) => s + d[key], 0)
    const peak = (a, b) => data.reduce((best, d, i, arr) => (d[a] + d[b] > arr[best][a] + arr[best][b] ? i : best), 0)
    return {
      income: sum('receitas'),
      expense: sum('despesas'),
      forecast: sum('receitas') + sum('receitasPrevistas') - sum('despesas') - sum('despesasPrevistas'),
      peakIn: peak('receitas', 'receitasPrevistas'),
      peakOut: peak('despesas', 'despesasPrevistas'),
      empty: data.every((d) => !d.receitas && !d.despesas && !d.receitasPrevistas && !d.despesasPrevistas),
      hasForecast: data.some((d) => d.receitasPrevistas || d.despesasPrevistas),
    }
  }, [data])
  // Linha, área e pontos: realizado em traço cheio; "com previstos" em traço tracejado.
  const lineData = useMemo(
    () => data.map((d) => ({ ...d, receitasTotal: d.receitas + d.receitasPrevistas, despesasTotal: d.despesas + d.despesasPrevistas })),
    [data],
  )

  const series = [
    { key: 'receitas', name: 'Receitas', color: colors.income },
    { key: 'receitasPrevistas', name: 'Receitas previstas', color: colors.income, hatched: true },
    { key: 'despesas', name: 'Despesas', color: colors.expense },
    { key: 'despesasPrevistas', name: 'Despesas previstas', color: colors.expense, hatched: true },
  ]
  const animation = { isAnimationActive: !reduced, animationDuration: 500, animationEasing: 'ease-out' }
  const pieData = series
    .map((s) => ({ ...s, value: data.reduce((sum, d) => sum + d[s.key], 0) }))
    .filter((s) => s.value > 0)

  /** Uma série no tipo escolhido (linha, área ou pontos). Função, não componente: o Recharts precisa do elemento direto. */
  const lineSeries = (key, color, dashed) => {
    const common = { dataKey: key, stroke: color, ...animation }
    const dot = { r: 3.5, fill: dashed ? colors.panel : color, stroke: color, strokeWidth: dashed ? 2 : 0 }
    if (type === 'dots') return <Line key={key} {...common} stroke="transparent" dot={{ ...dot, r: 4.5 }} activeDot={{ r: 7, fill: color }} />
    if (type === 'area' && !dashed) return <Area key={key} {...common} type="monotone" fill={color} fillOpacity={0.18} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
    return <Line key={key} {...common} type="monotone" strokeWidth={dashed ? 2 : 2.5} strokeDasharray={dashed ? '6 5' : undefined} dot={period === 'day' ? false : dot} activeDot={{ r: 5 }} />
  }

  const renderPieTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const slice = payload[0].payload
    const total = pieData.reduce((sum, d) => sum + d.value, 0)
    return <TooltipBox title={slice.name} rows={[{ ...slice, name: `${Math.round((slice.value / total) * 100)}% do período`, value: formatCurrency(slice.value) }]} />
  }

  const renderTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload
    const rows = series.filter((s) => point[s.key] > 0).map((s) => ({ ...s, value: formatCurrency(point[s.key]) }))
    const balance = point.receitas + point.receitasPrevistas - point.despesas - point.despesasPrevistas
    return (
      <TooltipBox
        title={label}
        rows={rows}
        footer={
          rows.length > 0 && (
            <p className="mt-2 flex justify-between gap-6 border-t border-ink/10 pt-2 font-semibold">
              <span>Saldo</span>
              <span className={`tabular ${balance < 0 ? 'text-loss' : ''}`}>
                {balance < 0 ? '−' : ''}
                {formatCurrency(Math.abs(balance))}
              </span>
            </p>
          )
        }
      />
    )
  }

  return (
    <section className="card space-y-5" aria-labelledby="chart-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="chart-title" className="card-title">
          <span className="icon-badge">
            <ChartColumn size={20} aria-hidden="true" />
          </span>
          Receitas x Despesas
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <ChartSettings id="finance" />
          <MonthNav value={month} onChange={setMonth} />
          <div className="segmented" role="group" aria-label="Agrupar por">
            <SlidingPill />
            {PERIODS.map((p) => (
              <button key={p.value} aria-pressed={period === p.value} onClick={() => setPeriod(p.value)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Totais grandes do período */}
      <dl className="stat-grid [--stat:100%] sm:[--stat:28%]">
        <div className="stat">
          <dt className="stat-label">Receitas realizadas</dt>
          <dd className="stat-value text-gain">+ {formatCurrency(totals.income)}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">Despesas realizadas</dt>
          <dd className="stat-value text-loss">− {formatCurrency(totals.expense)}</dd>
        </div>
        <div className="stat">
          <dt className="stat-label">Saldo previsto do período</dt>
          <dd className={`stat-value ${totals.forecast < 0 ? 'text-loss' : ''}`}>
            {totals.forecast < 0 ? '− ' : ''}
            {formatCurrency(Math.abs(totals.forecast))}
          </dd>
        </div>
      </dl>

      {/* Painel quase opaco: o vidro desfocado nunca atrapalha a leitura. */}
      <div className="panel relative">
        <div className="h-[280px] sm:h-[360px]" role="img" aria-label={`Gráfico de receitas e despesas por ${PERIODS.find((p) => p.value === period).label.toLowerCase()}`}>
          <ResponsiveContainer width="100%" height="100%">
            {type === 'pie' ? (
              <PieChart>
                <defs>
                  <HatchPattern id="hatch-income-pie" color={colors.income} />
                  <HatchPattern id="hatch-expense-pie" color={colors.expense} />
                </defs>
                <Tooltip content={renderPieTooltip} />
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="45%" outerRadius="80%" paddingAngle={2} stroke={colors.panel} strokeWidth={2} {...animation}>
                  {pieData.map((d) => (
                    <Cell key={d.key} fill={d.hatched ? `url(#hatch-${d.key.startsWith('receitas') ? 'income' : 'expense'}-pie)` : d.color} />
                  ))}
                </Pie>
              </PieChart>
            ) : type !== 'bar' ? (
              <ComposedChart data={lineData} margin={{ top: 24, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={colors.grid} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: colors.axis, fontSize: 12 }}
                  tickFormatter={(label) => (period === 'day' ? label.slice(0, 2) : label)}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={12}
                />
                <YAxis tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => compactNumber.format(v)} />
                <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1.5} />
                <Tooltip cursor={{ stroke: colors.zero, strokeDasharray: '4 4' }} content={renderTooltip} />
                {totals.hasForecast && lineSeries('receitasTotal', colors.income, true)}
                {totals.hasForecast && lineSeries('despesasTotal', colors.expense, true)}
                {lineSeries('receitas', colors.income)}
                {lineSeries('despesas', colors.expense)}
              </ComposedChart>
            ) : (
            <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }} barGap={2} barCategoryGap={period === "day" ? "8%" : "18%"}>
              <defs>
                <HatchPattern id="hatch-income" color={colors.income} />
                <HatchPattern id="hatch-expense" color={colors.expense} />
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={colors.grid} />
              <XAxis
                dataKey="label"
                tick={{ fill: colors.axis, fontSize: 12 }}
                tickFormatter={(label) => (period === 'day' ? label.slice(0, 2) : label)}
                axisLine={false}
                tickLine={false}
                minTickGap={12}
              />
              <YAxis tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => compactNumber.format(v)} />
              <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1.5} />
              <Tooltip cursor={{ fill: colors.grid }} content={renderTooltip} />
              <Bar dataKey="receitas" stackId="in" fill={colors.income} radius={[6, 6, 0, 0]} maxBarSize={28} {...animation} />
              <Bar dataKey="receitasPrevistas" stackId="in" fill="url(#hatch-income)" stroke={colors.panel} strokeWidth={2} radius={[6, 6, 0, 0]} maxBarSize={28} {...animation}>
                <LabelList
                  valueAccessor={(entry) => entry.payload.receitas + entry.payload.receitasPrevistas}
                  content={(props) => <PeakLabel {...props} peakIndex={totals.peakIn} color={colors.income} />}
                />
              </Bar>
              <Bar dataKey="despesas" stackId="out" fill={colors.expense} radius={[6, 6, 0, 0]} maxBarSize={28} {...animation} />
              <Bar dataKey="despesasPrevistas" stackId="out" fill="url(#hatch-expense)" stroke={colors.panel} strokeWidth={2} radius={[6, 6, 0, 0]} maxBarSize={28} {...animation}>
                <LabelList
                  valueAccessor={(entry) => entry.payload.despesas + entry.payload.despesasPrevistas}
                  content={(props) => <PeakLabel {...props} peakIndex={totals.peakOut} color={colors.expense} />}
                />
              </Bar>
            </BarChart>
            )}
          </ResponsiveContainer>
        </div>
        {totals.empty && <ChartEmpty message="Nenhum lançamento neste período." actionLabel="Registrar o primeiro" onAction={onCreate} />}
      </div>

      <ChartLegend
        items={
          type === 'bar' || type === 'pie'
            ? series
            : [
                { name: 'Receitas', color: colors.income },
                { name: 'Despesas', color: colors.expense },
                ...(totals.hasForecast ? [{ name: 'Tracejado: contando os previstos', color: colors.axis, hatched: true }] : []),
              ]
        }
      />
    </section>
  )
}
