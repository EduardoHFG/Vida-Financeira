import { Flame } from 'lucide-react'
import { useMemo } from 'react'
import { useFinanceStore } from '../../store/useFinanceStore'
import { useInvestmentStore } from '../../store/useInvestmentStore'
import { useTaskStore } from '../../store/useTaskStore'
import { formatMonthLabel, toISODate } from '../../utils/dates'
import { expandAll, formatCurrency, formatPercent, summarizeInvestments } from '../../utils/finance'
import { getRecurrence, getStreak } from '../../utils/habits'
import AnimatedNumber from '../ui/AnimatedNumber'

/** Saldo do mês até hoje: receitas menos despesas já ocorridas no mês atual. */
function monthBalance(transactions) {
  const prefix = toISODate(new Date()).slice(0, 7)
  return expandAll(transactions)
    .filter((o) => o.date.startsWith(prefix))
    .reduce((sum, o) => sum + (o.type === 'income' ? o.amount : -o.amount), 0)
}

function Highlight({ label, children, caption }) {
  return (
    <article className="card flex flex-col items-center justify-center gap-3 py-8 text-center [container-type:inline-size] sm:py-10">
      <h3 className="text-lg font-medium">{label}</h3>
      {children}
      <p className="text-sm font-medium text-muted">{caption}</p>
    </article>
  )
}

/** Três números de destaque, no estilo do "75%" do site de referência. */
export default function Highlights() {
  const transactions = useFinanceStore((s) => s.transactions)
  const investments = useInvestmentStore((s) => s.investments)
  const tasks = useTaskStore((s) => s.tasks)
  const today = toISODate(new Date())

  const balance = useMemo(() => monthBalance(transactions), [transactions])
  const portfolio = useMemo(() => summarizeInvestments(investments), [investments])
  const streak = useMemo(
    () => tasks.filter((t) => getRecurrence(t) !== 'once').reduce((best, t) => Math.max(best, getStreak(t, today)), 0),
    [tasks, today],
  )
  const hasHabits = tasks.some((t) => getRecurrence(t) !== 'once')
  const month = formatMonthLabel(new Date()).split(' de ')[0]

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Highlight label="Saldo do mês" caption={`Receitas menos despesas em ${month}`}>
        <AnimatedNumber
          value={balance}
          className={`big-number whitespace-nowrap text-[clamp(1.75rem,13cqi,4.5rem)] ${balance < 0 ? "text-loss" : ""}`}
          format={(v) => `${v < -0.004 ? '−' : ''}${formatCurrency(Math.abs(v)).replace(/\s/g, ' ')}`}
        />
      </Highlight>

      <Highlight
        label="Rendimento total"
        caption={investments.length ? `${portfolio.gain >= 0 ? '+' : '−'} ${formatCurrency(Math.abs(portfolio.gain))} sobre o que você aportou` : 'Cadastre onde seu dinheiro está guardado'}
      >
        <AnimatedNumber value={portfolio.percent} className={`big-number whitespace-nowrap text-[clamp(2rem,20cqi,4.5rem)] ${portfolio.percent < 0 ? "text-loss" : "text-info"}`} format={formatPercent} />
      </Highlight>

      <Highlight label="Sequência" caption={hasHabits ? (streak === 1 ? 'dia seguido no seu melhor hábito' : 'dias seguidos no seu melhor hábito') : 'Crie um hábito para começar'}>
        <span className="flex items-center gap-2">
          <Flame size={40} strokeWidth={1.75} className={streak > 0 ? 'text-warn' : 'text-muted'} aria-hidden="true" />
          <AnimatedNumber value={streak} className="big-number" format={(v) => String(Math.round(v))} />
        </span>
      </Highlight>
    </div>
  )
}
