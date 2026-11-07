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
  expense: ['Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Outros'],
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
  { id: 'tasks', label: 'Tarefas', icon: '✅' },
  { id: 'finance', label: 'Finanças', icon: '💰' },
  { id: 'receivables', label: 'A receber', icon: '📥' },
]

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

/** Categorias de valores a receber. */
export const RECEIVABLE_CATEGORIES = ['Salário', 'Freelance', 'Venda', 'Empréstimo', 'Reembolso', 'Aluguel', 'Outros']

/** Formas de recebimento. */
export const RECEIVABLE_METHODS = ['Pix', 'Transferência', 'Dinheiro', 'Cartão', 'Boleto']

/** Filtros da lista de valores a receber. */
export const RECEIVABLE_FILTERS = [
  { value: 'pending', label: 'Pendentes' },
  { value: 'overdue', label: 'Atrasados' },
  { value: 'received', label: 'Recebidos' },
  { value: 'all', label: 'Todos' },
]

/** Repetição de um valor a receber. */
export const RECEIVABLE_RECURRENCES = [
  { value: 'once', label: 'Única vez' },
  { value: 'installments', label: 'Parcelado' },
  { value: 'monthly', label: 'Mensal (12 meses)' },
]
