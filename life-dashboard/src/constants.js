// Constantes compartilhadas. Centralizar valores "fixos" aqui evita
// strings soltas espalhadas pelo código e facilita mudanças futuras.

/** Prioridades de tarefa (a ordem define o peso na ordenação). */
export const PRIORITIES = [
  { value: 'high', label: 'Alta', badge: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' },
  { value: 'medium', label: 'Média', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' },
  { value: 'low', label: 'Baixa', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' },
]

/** Categorias de tarefa. */
export const TASK_CATEGORIES = ['Pessoal', 'Trabalho', 'Estudos', 'Saúde', 'Casa']

/** Categorias de transação, separadas por tipo. */
export const FINANCE_CATEGORIES = {
  income: ['Salário', 'Freelance', 'Venda', 'Aluguel', 'Reembolso', 'Empréstimo', 'Investimentos', 'Outros'],
  expense: ['Moradia', 'Contas', 'Cartão', 'Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Impostos', 'Outros'],
}

/** Períodos disponíveis no gráfico financeiro. */
export const PERIODS = [
  { value: 'day', label: 'Dias' },
  { value: 'week', label: 'Semanas' },
  { value: 'month', label: 'Meses' },
]

/** Itens do menu lateral. */
export const NAV_ITEMS = [
  { id: 'overview', label: 'Visão geral', icon: '🏠' },
  { id: 'tasks', label: 'Check-in', icon: '✅' },
  { id: 'agenda', label: 'Agenda', icon: '📅' },
  { id: 'finance', label: 'Finanças', icon: '💰' },
  { id: 'receivables', label: 'A receber', icon: '📥' },
  { id: 'payables', label: 'A pagar', icon: '📤' },
  { id: 'planning', label: 'Planejamento', icon: '🎯' },
  { id: 'alerts', label: 'Alertas', icon: '🔔' },
  { id: 'account', label: 'Conta', icon: '👤' },
]

/** Preferências iniciais de alerta (usadas no site e no envio pelo servidor). */
export const DEFAULT_ALERT_SETTINGS = {
  checkin: { enabled: true, time: '20:00', onlyHigh: false },
  agenda: { enabled: true, time: '08:00', offsets: [7, 1, 0] },
  payables: { enabled: true, time: '09:00', offsets: [3, 1, 0], overdue: true },
  receivables: { enabled: true, time: '09:00', offsets: [1, 0], overdue: true },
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
  { value: 'monthly', label: 'Fixa todo mês' },
  { value: 'installments', label: 'Parcelada' },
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
    icon: '📥',
    iconBg: 'bg-emerald-100 dark:bg-emerald-500/15',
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
    doneAction: '✓ Recebi',
    addLabel: '📥 Adicionar valor a receber',
    empty: 'Nenhum valor a receber cadastrado.',
    doneConfirm:
      'Este valor já foi recebido.\n\nOK = excluir também a receita lançada nas Finanças\nCancelar = manter a receita no saldo',
  },
  payable: {
    title: 'Contas a pagar',
    icon: '📤',
    iconBg: 'bg-rose-100 dark:bg-rose-500/15',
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
    doneAction: '✓ Paguei',
    addLabel: '📤 Adicionar conta a pagar',
    empty: 'Nenhuma conta a pagar cadastrada.',
    doneConfirm:
      'Esta conta já foi paga.\n\nOK = excluir também a despesa lançada nas Finanças\nCancelar = manter a despesa no saldo',
  },
}

/** Antecedências que podem ser escolhidas nos alertas. */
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
