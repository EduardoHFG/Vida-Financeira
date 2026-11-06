import { useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import TaskWidget from './components/tasks/TaskWidget'
import FinanceWidget from './components/finance/FinanceWidget'
import InvestmentWidget from './components/finance/InvestmentWidget'

/**
 * Componente raiz: monta o layout e decide qual seção mostrar.
 *
 * A navegação aqui é só um `useState` (simples e suficiente para 3 telas).
 * Se o app crescer, o próximo passo natural é usar o React Router.
 */
export default function App() {
  const [section, setSection] = useState('overview')

  return (
    <div className="min-h-screen">
      <Sidebar active={section} onChange={setSection} />

      {/* md:pl-64 reserva o espaço da sidebar fixa em telas médias ou maiores */}
      <main className="mx-auto max-w-6xl p-4 md:pl-64 md:pr-6 md:pt-6">
        {section === 'overview' && (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <TaskWidget />
            <div className="space-y-6">
              <FinanceWidget compact />
              <InvestmentWidget />
            </div>
          </div>
        )}
        {section === 'tasks' && <TaskWidget />}
        {section === 'finance' && (
          <div className="space-y-6">
            <FinanceWidget />
            <InvestmentWidget />
          </div>
        )}
      </main>
    </div>
  )
}
