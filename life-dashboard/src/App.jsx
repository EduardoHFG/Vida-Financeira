import { useState } from 'react'
import { NAV_ITEMS } from './constants'
import AccountWidget from './components/account/AccountWidget'
import AgendaWidget, { UpcomingAppointments } from './components/agenda/AgendaWidget'
import AlertsWidget, { AlertList } from './components/alerts/AlertsWidget'
import BillWidget from './components/bills/BillWidget'
import BenefitsWidget from './components/finance/BenefitsWidget'
import FinanceWidget from './components/finance/FinanceWidget'
import InvestmentWidget from './components/finance/InvestmentWidget'
import PlanningWidget from './components/finance/PlanningWidget'
import Sidebar from './components/layout/Sidebar'
import TaskWidget from './components/tasks/TaskWidget'
import { useAlerts } from './hooks/useAlerts'

/** Saudação conforme a hora do dia. */
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

const SUBTITLES = {
  overview: 'Um resumo rápido da sua vida financeira e do seu dia.',
  tasks: 'Suas tarefas e hábitos, de ontem, de hoje e dos próximos dias.',
  agenda: 'Registre seus compromissos e receba avisos antes de cada um.',
  finance: 'Receitas, despesas, investimentos e benefícios.',
  receivables: 'Acompanhe quem te deve e quando o dinheiro vai entrar.',
  payables: 'Veja o que precisa pagar e o que está atrasado.',
  planning: 'Escolha quanto das suas entradas vai para cada objetivo.',
  alerts: 'Veja seus avisos e escolha o que quer receber e quando.',
  account: 'Acesse seus dados em qualquer aparelho.',
}

/** Finanças tem duas abas internas. */
function FinanceSection() {
  const [tab, setTab] = useState('general')
  return (
    <div className="space-y-5">
      <div className="segmented w-fit" role="group" aria-label="Abas de finanças">
        <button aria-pressed={tab === 'general'} onClick={() => setTab('general')}>Lançamentos e investimentos</button>
        <button aria-pressed={tab === 'benefits'} onClick={() => setTab('benefits')}>Benefícios</button>
      </div>
      {tab === 'general' ? (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <FinanceWidget />
          <InvestmentWidget />
        </div>
      ) : (
        <BenefitsWidget />
      )}
    </div>
  )
}

/**
 * Componente raiz: monta o layout e decide qual seção mostrar.
 *
 * A navegação aqui é só um `useState`, suficiente para estas telas.
 * Se o app crescer, o próximo passo natural é usar o React Router.
 */
export default function App() {
  const [section, setSection] = useState('overview')
  const alerts = useAlerts()
  const current = NAV_ITEMS.find((n) => n.id === section)
  const today = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="min-h-screen">
      <Sidebar active={section} onChange={setSection} alertCount={alerts.length} />

      {/* md:pl-72 reserva o espaço da sidebar fixa em telas médias ou maiores */}
      <main className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:pl-72 md:pr-8 md:pt-8">
        <header className="mb-6 flex animate-fade-up items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500 first-letter:uppercase dark:text-slate-400">{today}</p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {section === 'overview' ? `${greeting()}! 👋` : `${current.icon} ${current.label}`}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{SUBTITLES[section]}</p>
          </div>
          <button
            onClick={() => setSection('alerts')}
            className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-slate-200/70 bg-white text-lg shadow-soft transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
            aria-label={`Alertas: ${alerts.length} ativo(s)`}
          >
            <span aria-hidden>🔔</span>
            {alerts.length > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{alerts.length}</span>
            )}
          </button>
        </header>

        {section === 'overview' && (
          <div className="space-y-6">
            {alerts.length > 0 && (
              <section aria-label="Avisos" className="space-y-2">
                <AlertList alerts={alerts.slice(0, 3)} onOpen={setSection} />
                {alerts.length > 3 && (
                  <button className="btn-ghost text-xs font-semibold text-indigo-600 dark:text-indigo-400" onClick={() => setSection('alerts')}>
                    Ver todos os {alerts.length} avisos →
                  </button>
                )}
              </section>
            )}
            <div className="grid items-start gap-6 xl:grid-cols-2">
              <div className="space-y-6">
                <FinanceWidget compact />
              </div>
              <div className="space-y-6">
                <TaskWidget />
                <UpcomingAppointments onOpen={() => setSection('agenda')} />
                <BillWidget kind="payable" compact onOpen={() => setSection('payables')} />
                <BillWidget kind="receivable" compact onOpen={() => setSection('receivables')} />
              </div>
            </div>
          </div>
        )}
        {section === 'tasks' && <TaskWidget />}
        {section === 'agenda' && <AgendaWidget />}
        {section === 'finance' && <FinanceSection />}
        {section === 'receivables' && <BillWidget key="receivable" kind="receivable" />}
        {section === 'payables' && <BillWidget key="payable" kind="payable" />}
        {section === 'planning' && <PlanningWidget />}
        {section === 'alerts' && <AlertsWidget alerts={alerts} onOpen={setSection} />}
        {section === 'account' && <AccountWidget />}
      </main>
    </div>
  )
}
