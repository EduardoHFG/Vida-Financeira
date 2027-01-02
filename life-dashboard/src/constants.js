// Constantes compartilhadas. Centralizar valores "fixos" aqui evita
// strings soltas espalhadas pelo código e facilita mudanças futuras.

/** Prioridades de tarefa (a ordem define o peso na ordenação). */
export const PRIORITIES = [
  { value: 'high', label: 'Alta', badge: 'bg-data-out/15 text-loss' },
  { value: 'medium', label: 'Média', badge: 'bg-warn/15 text-warn' },
  { value: 'low', label: 'Baixa', badge: 'bg-ink/10 text-ink/75' },
]

/** Categorias de tarefa. */
export const TASK_CATEGORIES = ['Pessoal', 'Trabalho', 'Estudos', 'Saúde', 'Casa']

/** Abas fixas do check-in. As que a pessoa cria ficam na store (useTaskStore.lists). */
export const CHECKIN_TABS = [
  { id: 'geral', name: 'Geral' },
  { id: 'treino', name: 'Treino' },
]

/** Categorias de transação, separadas por tipo. */
export const FINANCE_CATEGORIES = {
  income: ['Salário', 'Freelance', 'Venda', 'Aluguel', 'Reembolso', 'Empréstimo', 'Investimentos', 'Outros'],
  expense: ['Moradia', 'Contas', 'Cartão', 'Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Impostos', 'Investimentos', 'Outros'],
}

/** Períodos disponíveis no gráfico financeiro. */
export const PERIODS = [
  { value: 'day', label: 'Dias' },
  { value: 'week', label: 'Semanas' },
  { value: 'month', label: 'Meses' },
]

/**
 * Abas do site. Cada uma tem o próprio endereço (/agenda, /financas…).
 * - short: nome curto, usado nos botões das abas;
 * - main:  aparece nas abas do topo (computador). Alertas, app e conta ficam nos ícones ao lado;
 * - tab:   aparece na barra de baixo do celular. As outras ficam no menu "Mais".
 */
export const NAV_ITEMS = [
  { id: 'hoje', label: 'Hoje', short: 'Hoje', main: true, tab: true },
  { id: 'agenda', label: 'Agenda', short: 'Agenda', main: true, tab: true, description: 'Registre seus compromissos. Você recebe avisos antes de cada um.' },
  { id: 'financas', label: 'Finanças', short: 'Finanças', main: true, tab: true, description: 'Receitas, despesas e o que ainda está previsto para o mês.' },
  { id: 'contas', label: 'Contas a pagar e a receber', short: 'Contas', main: true, tab: true, description: 'O que você precisa pagar e o que tem para receber.' },
  { id: 'cartoes', label: 'Cartões de crédito', short: 'Cartões', main: true, description: 'Faturas, parcelas e o limite de cada cartão.' },
  { id: 'guardado', label: 'Guardado e investimentos', short: 'Guardado', main: true, description: 'Quanto você guardou, quanto rendeu e o saldo dos seus benefícios.' },
  { id: 'planejamento', label: 'Planejamento', short: 'Planejamento', main: true, description: 'Suas metas, os limites de gasto por categoria e a divisão das entradas.' },
  { id: 'alertas', label: 'Alertas', short: 'Alertas', description: 'Veja seus avisos e escolha o que quer receber e quando.' },
  { id: 'conta', label: 'Sua conta', short: 'Conta', description: 'Sua foto, seu nome e o acesso aos seus dados.' },
  { id: 'aplicativo', label: 'Baixar o app', short: 'App', description: 'Para celular e computador: o que é, onde funciona e como instalar.' },
]

/** Preferências iniciais de alerta (usadas no site e no envio pelo servidor). */
export const DEFAULT_ALERT_SETTINGS = {
  checkin: { enabled: true, time: '20:00', onlyHigh: false },
  agenda: { enabled: true, time: '08:00', offsets: [7, 1, 0], minutes: [30] },
  payables: { enabled: true, time: '09:00', offsets: [3, 1, 0], overdue: true },
  receivables: { enabled: true, time: '09:00', offsets: [1, 0], overdue: true },
  cards: { enabled: true, time: '09:00', offsets: [3, 1, 0], overdue: true },
  budgets: { enabled: true, threshold: 80 },
}

/** Dias da semana (o número bate com Date.getDay(): 0 = domingo). */
export const WEEKDAYS = [
  { value: 0, label: 'Dom', short: 'D' },
  { value: 1, label: 'Seg', short: 'S' },
  { value: 2, label: 'Ter', short: 'T' },
  { value: 3, label: 'Qua', short: 'Q' },
  { value: 4, label: 'Qui', short: 'Q' },
  { value: 5, label: 'Sex', short: 'S' },
  { value: 6, label: 'Sáb', short: 'S' },
]

/** Tipos de repetição de uma tarefa. */
export const TASK_RECURRENCES = [
  { value: 'once', label: 'Só uma vez' },
  { value: 'daily', label: 'Hábito: todo dia' },
  { value: 'weekly', label: 'Hábito: dias da semana' },
]

/** Tipos de repetição de uma transação financeira. */
export const TRANSACTION_RECURRENCES = [
  { value: 'once', label: 'Única vez' },
  { value: 'weekly', label: 'Fixa toda semana' },
  { value: 'monthly', label: 'Fixa todo mês' },
  { value: 'installments', label: 'Parcelada' },
]

/** Repetição de um compromisso da agenda (sem o campo = não repete). */
export const APPOINTMENT_REPEATS = [
  { value: 'none', label: 'Não repete' },
  { value: 'daily', label: 'Todo dia' },
  { value: 'weekly', label: 'Toda semana' },
  { value: 'monthly', label: 'Todo mês' },
  { value: 'yearly', label: 'Todo ano' },
]

/** Valores rápidos (atalhos) mostrados nos formulários de valor. */
export const QUICK_AMOUNTS = [50, 100, 200, 500, 1000]

/** Formas de pagamento/recebimento. */
export const BILL_METHODS = ['Pix', 'Transferência', 'Dinheiro', 'Cartão', 'Boleto']

/** Repetição de uma conta a pagar/receber. */
export const BILL_RECURRENCES = [
  { value: 'once', label: 'Única vez' },
  { value: 'installments', label: 'Parcelado' },
  { value: 'monthly', label: 'Mensal (12 meses)' },
]

/** O que muda entre "a receber" e "a pagar". */
export const BILL_CONFIG = {
  receivable: {
    title: 'Valores a receber',
    section: 'receivables',
    transactionType: 'income',
    partyLabel: 'De quem?',
    partyPlaceholder: 'Ex.: Cliente João, Empresa X',
    descriptionPlaceholder: 'Ex.: Site institucional',
    methodLabel: 'Forma de recebimento',
    categories: ['Salário', 'Freelance', 'Venda', 'Empréstimo', 'Reembolso', 'Aluguel', 'Outros'],
    pendingLabel: 'A receber',
    doneMonthLabel: 'Recebido no mês',
    doneLabel: 'Recebido',
    doneFilter: 'Recebidos',
    doneAction: 'Recebi', newLabel: 'Novo valor',
    addLabel: 'Adicionar valor a receber',
    empty: 'Nenhum valor a receber cadastrado.',
  },
  payable: {
    title: 'Contas a pagar',
    section: 'payables',
    transactionType: 'expense',
    partyLabel: 'Para quem?',
    partyPlaceholder: 'Ex.: Imobiliária, Enel, Cartão Nubank',
    descriptionPlaceholder: 'Ex.: Conta de luz',
    methodLabel: 'Forma de pagamento',
    categories: ['Moradia', 'Contas', 'Cartão', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Impostos', 'Lazer', 'Outros'],
    pendingLabel: 'A pagar',
    doneMonthLabel: 'Pago no mês',
    doneLabel: 'Pago',
    doneFilter: 'Pagos',
    doneAction: 'Paguei', newLabel: 'Nova conta',
    addLabel: 'Adicionar conta a pagar',
    empty: 'Nenhuma conta a pagar cadastrada.',
  },
}

/** Antecedências que podem ser escolhidas nos alertas. */
/** Lembrete pouco antes de um compromisso com horário (em minutos). */
export const ALERT_MINUTES = [
  { value: 15, label: '15 min antes' },
  { value: 30, label: '30 min antes' },
  { value: 60, label: '1 hora antes' },
  { value: 120, label: '2 horas antes' },
]

export const ALERT_OFFSETS = [
  { value: 0, label: 'No dia' },
  { value: 1, label: '1 dia antes' },
  { value: 2, label: '2 dias antes' },
  { value: 3, label: '3 dias antes' },
  { value: 7, label: '1 semana antes' },
  { value: 15, label: '15 dias antes' },
  { value: 30, label: '30 dias antes' },
]

/** Paleta das divisões do planejamento (ordem fixa). */
export const PLAN_COLORS = ['#4f46e5', '#0891b2', '#d97706', '#c026d3', '#65a30d', '#e11d48']
