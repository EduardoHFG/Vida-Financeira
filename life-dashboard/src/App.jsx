import { useEffect, useRef } from 'react'
import { NAV_ITEMS } from './constants'
import AccountWidget from './components/account/AccountWidget'
import AgendaWidget, { UpcomingAppointments } from './components/agenda/AgendaWidget'
import EnableAlerts from './components/alerts/EnableAlerts'
import AlertsWidget, { AlertList } from './components/alerts/AlertsWidget'
import GetAppWidget from './components/app/GetAppWidget'
import AuthScreen, { LoadingScreen } from './components/auth/AuthScreen'
import BillWidget from './components/bills/BillWidget'
import CardsWidget from './components/cards/CardsWidget'
import BenefitsWidget from './components/finance/BenefitsWidget'
import FinanceWidget from './components/finance/FinanceWidget'
import InvestmentWidget from './components/finance/InvestmentWidget'
import PlanningWidget from './components/finance/PlanningWidget'
import BudgetWidget from './components/planning/BudgetWidget'
import GoalsWidget from './components/planning/GoalsWidget'
import AppHeader from './components/layout/AppHeader'
import Hero from './components/layout/Hero'
import InstallPrompt from './components/layout/InstallPrompt'
import OfflineNotice from './components/layout/OfflineNotice'
import Highlights from './components/layout/Highlights'
import Page from './components/layout/Page'
import TabBar from './components/layout/TabBar'
import TaskWidget from './components/tasks/TaskWidget'
import Toaster from './components/ui/Toaster'
import { useAlerts } from './hooks/useAlerts'
import { useApplyAppearance } from './hooks/useApplyAppearance'
import { linkTo, navigate, openArea, scrollToSection, takePendingTarget, useRoute } from './lib/navigation'
import { supabase } from './lib/supabase'
import { useAuthStore } from './store/useAuthStore'

const ITEM = Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item]))

/** Aba "Hoje": resumo do dia, avisos mais importantes, check-in e próximos compromissos. */
function TodayPage({ alerts }) {
  return (
    <div className="space-y-5 sm:space-y-6">
      <Hero />
      <EnableAlerts />
      <Highlights />
      {alerts.length > 0 && (
        <div className="space-y-2">
          <AlertList alerts={alerts.slice(0, 3)} onOpen={openArea} />
          {alerts.length > 3 && (
            <a {...linkTo('alertas')} className="btn-ghost">
              Ver todos os {alerts.length} avisos
            </a>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <TaskWidget />
        <UpcomingAppointments onOpen={() => navigate('agenda')} />
      </div>
    </div>
  )
}

/** Conteúdo de cada aba (exceto "Hoje"). */
const PAGES = {
  agenda: () => <AgendaWidget />,
  financas: () => <FinanceWidget />,
  contas: () => (
    <div className="grid grid-cols-1 items-start gap-5 sm:gap-6 xl:grid-cols-2">
      <BillWidget key="payable" kind="payable" />
      <BillWidget key="receivable" kind="receivable" />
    </div>
  ),
  cartoes: () => <CardsWidget />,
  guardado: () => (
    <>
      <InvestmentWidget />
      <BenefitsWidget />
    </>
  ),
  planejamento: () => (
    <>
      <GoalsWidget />
      <BudgetWidget />
      <PlanningWidget />
    </>
  ),
  alertas: ({ alerts }) => <AlertsWidget alerts={alerts} onOpen={openArea} />,
  conta: () => <AccountWidget />,
  aplicativo: () => <GetAppWidget />,
}

/** O site depois de entrar: barra do topo, a aba aberta e a barra de abas do celular. */
function Dashboard() {
  const alerts = useAlerts()
  const page = useRoute()
  const firstRender = useRef(true)

  // Ao trocar de aba: título da guia, volta ao topo e foco no título (ou na parte pedida).
  useEffect(() => {
    document.title = page === 'hoje' ? 'Vida Financeira' : `${ITEM[page].label} · Vida Financeira`
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const target = takePendingTarget()
    if (target && target !== 'page-title') {
      scrollToSection(target)
      return
    }
    window.scrollTo(0, 0)
    if (target) document.getElementById('page-title')?.focus({ preventScroll: true })
  }, [page])

  // Notificação tocada: abre a página do aviso (o service worker manda a área por mensagem,
  // ou abre o site com ?abrir=área quando ele estava fechado).
  useEffect(() => {
    const area = new URLSearchParams(location.search).get('abrir')
    if (area) {
      history.replaceState(null, '', location.pathname)
      // Espera a página terminar de carregar; antes disso o navegador desfaz a rolagem até a parte do aviso.
      const open = () => setTimeout(() => openArea(area), 100)
      if (document.readyState === 'complete') open()
      else window.addEventListener('load', open, { once: true })
    }
    const onMessage = (event) => event.data?.type === 'abrir-aviso' && openArea(String(event.data.area))
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage)
  }, [])

  const Content = PAGES[page]

  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-ink px-5 py-3 font-medium text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:px-5 focus:py-3"
      >
        Pular para o conteúdo
      </a>

      <AppHeader page={page} alertCount={alerts.length} />

      <main id="conteudo" tabIndex={-1} className="px-4 pb-32 pt-5 outline-none sm:px-6 sm:pt-6 lg:pb-16 lg:pt-8">
        {/* `key` recria a aba ao trocar, o que faz o conteúdo entrar com animação. */}
        <OfflineNotice />
        <div key={page} className="mx-auto max-w-6xl">
          {page === 'hoje' ? (
            <TodayPage alerts={alerts} />
          ) : (
            <Page title={ITEM[page].label} description={ITEM[page].description}>
              <Content alerts={alerts} />
            </Page>
          )}
          <footer className="pt-12 text-center text-sm text-muted">Vida Financeira · seus dados ficam com você</footer>
        </div>
      </main>

      <TabBar page={page} alertCount={alerts.length} />
      {page !== 'aplicativo' && <InstallPrompt />}
    </>
  )
}

/**
 * Com a conta online ativada, é preciso entrar (ou criar uma conta) antes de ver o site.
 * Sem ela (variáveis do Supabase ausentes), o site funciona direto, só neste navegador.
 */
export default function App() {
  useApplyAppearance()
  const ready = useAuthStore((s) => s.ready)
  const user = useAuthStore((s) => s.user)
  const recovery = useAuthStore((s) => s.recovery)

  let screen
  if (!supabase) screen = <Dashboard />
  else if (!ready) screen = <LoadingScreen />
  // A chave recria a tela se o link de recuperação chegar com ela já aberta.
  else if (!user || recovery) screen = <AuthScreen key={recovery ? 'recovery' : 'auth'} recovery={Boolean(user && recovery)} />
  else screen = <Dashboard />

  return (
    <>
      {screen}
      <Toaster />
    </>
  )
}
