import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PERIODS } from '../../constants'
import { startOfMonth } from '../../utils/dates'
import { buildChartData, formatCurrency } from '../../utils/finance'
import MonthNav from '../ui/MonthNav'

/** Valores curtos no eixo Y: 1500 -> "1,5 mil". */
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

const INCOME = '#0d9488'
const EXPENSE = '#e11d48'
const INCOME_FORECAST = '#5eead4'
const EXPENSE_FORECAST = '#fda4af'

/**
 * Gráfico de receitas x despesas até o fim do mês escolhido.
 * Barras cheias = já aconteceu; barras claras = previsto
 * (lançamentos futuros e contas pendentes).
 *
 * Props:
 * - transactions: lista completa de transações
 * - bills:        { receivables, payables }
 */
export default function FinanceChart({ transactions, bills }) {
  const [period, setPeriod] = useState('day')
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const data = useMemo(() => buildChartData(transactions, period, month, bills), [transactions, period, month, bills])

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Receitas x Despesas</h3>
        <div className="flex flex-wrap items-center gap-2">
          <MonthNav value={month} onChange={setMonth} />
          <div className="segmented" role="group" aria-label="Período">
            {PERIODS.map((p) => (
              <button key={p.value} aria-pressed={period === p.value} onClick={() => setPeriod(p.value)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* "text-slate-400" + stroke/fill "currentColor" fazem o gráfico acompanhar o tema */}
      <div className="h-72 text-slate-400">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -12, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={12} />
            <YAxis tick={{ fill: 'currentColor', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => compact.format(v)} />
            <Tooltip
              cursor={{ fill: 'currentColor', fillOpacity: 0.08 }}
              formatter={(value) => formatCurrency(value)}
              contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.15)', fontSize: 12, color: '#0f172a' }}
            />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="receitas" name="Receitas" stackId="in" fill={INCOME} maxBarSize={24} />
            <Bar dataKey="receitasPrevistas" name="Receitas previstas" stackId="in" fill={INCOME_FORECAST} radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Bar dataKey="despesas" name="Despesas" stackId="out" fill={EXPENSE} maxBarSize={24} />
            <Bar dataKey="despesasPrevistas" name="Despesas previstas" stackId="out" fill={EXPENSE_FORECAST} radius={[4, 4, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
