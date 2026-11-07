import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PERIODS } from '../../constants'
import { buildChartData, formatCurrency } from '../../utils/finance'

/** Valores curtos no eixo Y: 1500 -> "1,5 mil". */
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/**
 * Gráfico de receitas x despesas com alternância de período (dias/semanas/meses).
 *
 * Props:
 * - transactions: lista completa de transações
 *
 * O período escolhido é estado LOCAL do gráfico: nenhum outro componente precisa dele.
 * Os dados são recalculados (useMemo) só quando as transações ou o período mudam.
 */
export default function FinanceChart({ transactions }) {
  const [period, setPeriod] = useState('day')
  const data = useMemo(() => buildChartData(transactions, period), [transactions, period])

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Receitas x Despesas</h3>

        <div className="segmented" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <button key={p.value} aria-pressed={period === p.value} onClick={() => setPeriod(p.value)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* "text-slate-400" + stroke/fill "currentColor" fazem o gráfico acompanhar o tema */}
      <div className="h-64 text-slate-400">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -12, bottom: 0 }} barGap={2}>
            <defs>
              <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'currentColor', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => compact.format(v)} />
            <Tooltip
              cursor={{ fill: 'currentColor', fillOpacity: 0.08 }}
              formatter={(value) => formatCurrency(value)}
              contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.15)', fontSize: 12 }}
            />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="receitas" name="Receitas" fill="url(#gIncome)" radius={[6, 6, 0, 0]} maxBarSize={28} />
            <Bar dataKey="despesas" name="Despesas" fill="url(#gExpense)" radius={[6, 6, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
