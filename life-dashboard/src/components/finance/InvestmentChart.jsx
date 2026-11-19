import { TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useThemeColors } from '../../hooks/useThemeColors'
import { calculateReturn, formatCurrency, formatPercent } from '../../utils/finance'
import { ChartEmpty, ChartLegend, TooltipBox, niceAxis } from './ChartParts'
import ChartSettings, { useChartType } from './ChartSettings'

/** Cores das fatias da pizza (a primeira é a cor de investimentos escolhida). */
const PIE_COLORS = ['#a855f7', '#22c55e', '#f97316', '#ec4899', '#06b6d4', '#eab308', '#6366f1', '#14b8a6']

/** Rótulo do valor: acima da barra quando positivo, abaixo quando negativo. */
function PercentLabel({ x, y, width, height, value, color }) {
  // Em barras negativas a altura pode vir negativa; por isso usamos o topo e a base reais.
  const top = Math.min(y, y + height)
  const bottom = Math.max(y, y + height)
  return (
    <text x={x + width / 2} y={value < 0 ? bottom + 18 : top - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill={color}>
      {formatPercent(value)}
    </text>
  )
}

/**
 * Rendimento (%) de cada investimento, em card próprio.
 * Azul = rendendo; vermelho = abaixo do que foi aportado (com sinal no rótulo).
 *
 * Props:
 * - investments: lista de investimentos
 * - onCreate:    abre o cadastro (estado vazio)
 * - onOpen(id):  abre a evolução dia a dia do investimento clicado
 */
export default function InvestmentChart({ investments, onCreate, onOpen }) {
  const colors = useThemeColors('investments')
  const type = useChartType('investments')
  const reduced = useReducedMotion()
  const data = investments.map((i) => ({ id: i.id, name: i.name, value: i.current, ...calculateReturn(i) }))
  const totalValue = data.reduce((sum, d) => sum + Math.max(0, d.value), 0)
  const pieColor = (index) => (index === 0 ? colors.invest : PIE_COLORS[(index - 1) % PIE_COLORS.length])
  const open = (payload) => payload?.id && onOpen(payload.id)
  // Escala em números redondos, com folga para os rótulos acima (e abaixo, se negativo) das barras.
  const percents = data.map((d) => d.percent)
  const axis = niceAxis(Math.min(0, ...percents) * 1.4, Math.max(0, ...percents) * 1.3)

  const renderTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload
    const color = point.percent >= 0 ? colors.invest : colors.expense
    if (type === 'pie') {
      return (
        <TooltipBox
          title={point.name}
          rows={[
            { name: 'Vale', value: formatCurrency(point.value), color: payload[0].payload.fill },
            { name: 'Do total guardado', value: `${totalValue ? Math.round((Math.max(0, point.value) / totalValue) * 100) : 0}%`, color: payload[0].payload.fill },
            { name: 'Rendimento', value: formatPercent(point.percent), color },
          ]}
        />
      )
    }
    return (
      <TooltipBox
        title={point.name}
        rows={[
          { name: 'Rendimento', value: formatPercent(point.percent), color },
          { name: 'Ganho', value: `${point.gain >= 0 ? '+' : '−'} ${formatCurrency(Math.abs(point.gain))}`, color },
        ]}
      />
    )
  }

  return (
    <section className="card space-y-5" aria-labelledby="invest-chart-title">
      <header className="flex items-center justify-between gap-3">
        <h2 id="invest-chart-title" className="card-title">
          <span className="icon-badge">
            <TrendingUp size={20} aria-hidden="true" />
          </span>
          {type === 'pie' ? 'Onde está seu dinheiro' : 'Rendimento por investimento'}
        </h2>
        <ChartSettings id="investments" />
      </header>

      <div className="panel relative">
        <div className={`h-[280px] sm:h-[360px] ${data.length ? 'cursor-pointer' : ''}`} role="img" aria-label="Gráfico do rendimento em porcentagem de cada investimento">
          <ResponsiveContainer width="100%" height="100%">
            {type === 'pie' ? (
              <PieChart>
                <Tooltip content={renderTooltip} />
                <Pie
                  data={data.filter((d) => d.value > 0).map((d, i) => ({ ...d, fill: pieColor(i) }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="45%"
                  outerRadius="80%"
                  paddingAngle={2}
                  stroke={colors.panel}
                  strokeWidth={2}
                  isAnimationActive={!reduced}
                  onClick={(slice) => open(slice?.payload ?? slice)}
                />
              </PieChart>
            ) : type !== 'bar' ? (
              <LineChart data={data} margin={{ top: 28, right: 16, left: 0, bottom: 0 }} onClick={(state) => open(state?.activePayload?.[0]?.payload)}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={colors.grid} />
                <XAxis dataKey="name" tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} interval={0} padding={{ left: 24, right: 24 }} />
                <YAxis
                  tick={{ fill: colors.axis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                  tickFormatter={(v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`}
                  domain={axis.domain}
                  ticks={axis.ticks}
                />
                <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1.5} />
                <Tooltip cursor={{ stroke: colors.zero, strokeDasharray: '4 4' }} content={renderTooltip} />
                <Line
                  dataKey="percent"
                  type="monotone"
                  stroke={type === 'dots' ? 'transparent' : colors.invest}
                  strokeWidth={2.5}
                  isAnimationActive={!reduced}
                  dot={({ cx, cy, payload, index }) => (
                    <circle key={index} cx={cx} cy={cy} r={type === 'dots' ? 7 : 5} fill={payload.percent >= 0 ? colors.invest : colors.expense} stroke={colors.panel} strokeWidth={2} />
                  )}
                  activeDot={{ r: 8 }}
                >
                  <LabelList dataKey="percent" position="top" offset={12} formatter={formatPercent} fill={colors.ink} fontSize={13} fontWeight={700} />
                </Line>
              </LineChart>
            ) : (
            <BarChart
              data={data}
              margin={{ top: 28, right: 8, left: 0, bottom: 0 }}
              barCategoryGap="24%"
              onClick={(state) => {
                const id = state?.activePayload?.[0]?.payload?.id
                if (id) onOpen(id)
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke={colors.grid} />
              <XAxis dataKey="name" tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
              <YAxis
                tick={{ fill: colors.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={(v) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`}
                domain={axis.domain}
                ticks={axis.ticks}
              />
              <ReferenceLine y={0} stroke={colors.zero} strokeWidth={1.5} />
              <Tooltip cursor={{ fill: colors.grid }} content={renderTooltip} />
              <Bar dataKey="percent" radius={[8, 8, 8, 8]} maxBarSize={56} isAnimationActive={!reduced} animationDuration={500}>
                {data.map((d) => (
                  <Cell key={d.name} fill={d.percent >= 0 ? colors.invest : colors.expense} />
                ))}
                <LabelList dataKey="percent" content={(props) => <PercentLabel {...props} color={colors.ink} />} />
              </Bar>
            </BarChart>
            )}
          </ResponsiveContainer>
        </div>
        {data.length === 0 && <ChartEmpty message="Nenhum investimento cadastrado ainda." actionLabel="Cadastrar o primeiro" onAction={onCreate} />}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <ChartLegend
          items={
            type === 'pie'
              ? data.filter((d) => d.value > 0).map((d, i) => ({ name: d.name, color: pieColor(i) }))
              : [
                  { name: 'Rendendo', color: colors.invest },
                  { name: 'Abaixo do aportado', color: colors.expense },
                ]
          }
        />
        {data.length > 0 && (
          <p className="text-sm text-muted">Toque {type === 'pie' ? 'numa fatia' : type === 'bar' ? 'numa barra' : 'num ponto'} para ver a evolução dia a dia.</p>
        )}
      </div>
    </section>
  )
}
