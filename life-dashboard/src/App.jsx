import { NAV_ITEMS } from './constants'
import AccountWidget from './components/account/AccountWidget'
import AgendaWidget, { UpcomingAppointments } from './components/agenda/AgendaWidget'
import AlertsWidget, { AlertList } from './components/alerts/AlertsWidget'
import BillWidget from './components/bills/BillWidget'
import BenefitsWidget from './components/finance/BenefitsWidget'
import FinanceWidget from './components/finance/FinanceWidget'
import InvestmentWidget from './components/finance/InvestmentWidget'
import PlanningWidget from './components/finance/PlanningWidget'
import FloatingNav from './components/layout/FloatingNav'
import Hero from './components/layout/Hero'
import Highlights from './components/layout/Highlights'
import Section from './components/layout/Section'
import TaskWidget from './components/tasks/TaskWidget'
import Toaster from './components/ui/Toaster'
import { useActiveSection } from './hooks/useActiveSection'
import { useAlerts } from './hooks/useAlerts'
import { scrollToSection } from './lib/navigation'

const SECTION_IDS = NAV_ITEMS.map((item) => item.id)

/**
 * Página única com as seções empilhadas, como no site de referência.
 * A navegação flutuante leva a cada seção; o que é de hoje vem primeiro.
 */
export default function App() {
  const alerts = useAlerts()
  const [active, setActive] = useActiveSection(SECTION_IDS)

  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-ink px-5 py-3 font-medium text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:px-5 focus:py-3"
      >
        Pular para o conteúdo
      </a>

      <FloatingNav active={active} onNavigate={setActive} alertCount={alerts.length} />

      <main id="conteudo" className="px-4 pb-32 pt-4 sm:px-6 sm:pt-6 md:pb-20 md:pr-[7.5rem] xl:px-[7.5rem]">
        <div className="mx-auto max-w-5xl space-y-20">
          <section id="hoje" aria-labelledby="hoje-title" tabIndex={-1} className="scroll-mt-6 space-y-6 outline-none">
            <Hero alertCount={alerts.length} />
            {/* Título só para leitores de tela: mantém a ordem h1 > h2 > h3. */}
            <h2 id="hoje-title" className="sr-only">
              Hoje
            </h2>
            <Highlights />
            {alerts.length > 0 && (
              <div className="space-y-2">
                <AlertList alerts={alerts.slice(0, 3)} onOpen={scrollToSection} />
                {alerts.length > 3 && (
                  <a href="#alertas" className="btn-ghost">
                    Ver todos os {alerts.length} avisos
                  </a>
                )}
              </div>
            )}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <TaskWidget />
              <UpcomingAppointments onOpen={() => scrollToSection('agenda')} />
            </div>
          </section>

          <Section id="agenda" title="Agenda" description="Registre seus compromissos. Você recebe avisos antes de cada um.">
            <AgendaWidget />
          </Section>

          <Section id="financas" title="Finanças" description="Receitas, despesas e o que ainda está previsto para o mês.">
            <FinanceWidget />
          </Section>

          <Section id="contas" title="Contas" description="O que você precisa pagar e o que tem para receber.">
            <div className="grid items-start gap-6 xl:grid-cols-2">
              <BillWidget key="payable" kind="payable" />
              <BillWidget key="receivable" kind="receivable" />
            </div>
          </Section>

          <Section id="guardado" title="Guardado e investimentos" description="Quanto você guardou, quanto rendeu e o saldo dos seus benefícios.">
            <InvestmentWidget />
            <BenefitsWidget />
          </Section>

          <Section id="planejamento" title="Planejamento" description="Escolha quanto das suas entradas vai para cada objetivo.">
            <PlanningWidget />
          </Section>

          <Section id="alertas" title="Alertas" description="Veja seus avisos e escolha o que quer receber e quando.">
            <AlertsWidget alerts={alerts} onOpen={scrollToSection} />
          </Section>

          <Section id="conta" title="Sua conta" description="Seu nome e o acesso aos seus dados em qualquer aparelho.">
            <AccountWidget />
          </Section>

          <footer className="pb-4 text-center text-sm text-muted">Vida Financeira · seus dados ficam com você</footer>
        </div>
      </main>

      <Toaster />
    </>
  )
}
