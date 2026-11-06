import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { calculateReturn, formatPercent } from '../../utils/finance'

/**
 * Gráfico de rendimento (%) de cada investimento.
 * Barra verde = está rendendo; vermelha = está abaixo do que foi aportado.
 *
 * Props:
 * - investments: lista de investimentos
 */
export default function InvestmentChart({ investments }) {
  const data = investments.map((i) => ({ name: i.name, percent: calculateReturn(i).percent }))

  return (
    <div className="h-56 text-slate-500">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.2} />
          <XAxis dataKey="name" tick={{ fill: 'currentColor', fontSize: 11 }} stroke="currentColor" />
          <YAxis tick={{ fill: 'currentColor', fontSize: 11 }} stroke="currentColor" tickFormatter={(v) => `${v}%`} />
          <ReferenceLine y={0} stroke="currentColor" />
          <Tooltip
            formatter={(value) => [formatPercent(value), 'Rendimento']}
            contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,.15)' }}
          />
          <Bar dataKey="percent" radius={[4, 4, 0, 0]}>
            {/* Cell permite colorir cada barra individualmente */}
            {data.map((d, index) => (
              <Cell key={index} fill={d.percent >= 0 ? '#10b981' : '#ef4444'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
