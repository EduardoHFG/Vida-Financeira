import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PERIODS } from '../../constants'
import { buildChartData, formatCurrency } from '../../utils/finance'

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
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Receitas x Despesas</h3>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                period === p.value ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* "text-slate-500" + stroke/fill "currentColor" fazem o gráfico acompanhar o tema */}
      <div className="h-64 text-slate-500">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 11 }} stroke="currentColor" />
            <YAxis tick={{ fill: 'currentColor', fontSize: 11 }} stroke="currentColor" />
            <Tooltip
              formatter={(value) => formatCurrency(value)}
              contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,.15)' }}
            />
            <Legend />
            <Bar dataKey="receitas" name="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} />
            <Bar dataKey="despesas" name="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
