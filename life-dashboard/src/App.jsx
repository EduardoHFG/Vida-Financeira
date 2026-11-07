import { useState } from 'react'
import { NAV_ITEMS } from './constants'
import Sidebar from './components/layout/Sidebar'
import TaskWidget from './components/tasks/TaskWidget'
import FinanceWidget from './components/finance/FinanceWidget'
import InvestmentWidget from './components/finance/InvestmentWidget'
import ReceivableWidget from './components/receivables/ReceivableWidget'

/** Saudação conforme a hora do dia. */
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

const SUBTITLES = {
  overview: 'Um resumo rápido da sua vida financeira e do seu dia.',
  tasks: 'Suas tarefas e hábitos de hoje.',
  finance: 'Receitas, despesas e onde seu dinheiro está guardado.',
  receivables: 'Acompanhe quem te deve e quando o dinheiro vai entrar.',
}

/**
 * Componente raiz: monta o layout e decide qual seção mostrar.
 *
 * A navegação aqui é só um `useState` (simples e suficiente para poucas telas).
 * Se o app crescer, o próximo passo natural é usar o React Router.
 */
export default function App() {
  const [section, setSection] = useState('overview')
  const current = NAV_ITEMS.find((n) => n.id === section)
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="min-h-screen">
      <Sidebar active={section} onChange={setSection} />

      {/* md:pl-72 reserva o espaço da sidebar fixa em telas médias ou maiores */}
      <main className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:pl-72 md:pr-8 md:pt-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-2 animate-fade-up">
          <div>
            <p className="text-sm font-medium text-slate-500 first-letter:uppercase dark:text-slate-400">{today}</p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {section === 'overview' ? `${greeting()}! 👋` : `${current.icon} ${current.label}`}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{SUBTITLES[section]}</p>
          </div>
        </header>

        {section === 'overview' && (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <FinanceWidget compact />
            </div>
            <div className="space-y-6">
              <ReceivableWidget compact onOpen={() => setSection('receivables')} />
              <TaskWidget />
              <InvestmentWidget />
            </div>
          </div>
        )}
        {section === 'tasks' && <TaskWidget />}
        {section === 'finance' && (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <FinanceWidget />
            <InvestmentWidget />
          </div>
        )}
        {section === 'receivables' && <ReceivableWidget />}
      </main>
    </div>
  )
}
