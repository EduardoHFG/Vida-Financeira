// Funções utilitárias de data.
// Trabalhamos com strings "YYYY-MM-DD" e sempre as convertemos em datas LOCAIS.
// (new Date('2025-01-10') interpretaria como UTC e poderia "voltar um dia".)

const pad = (n) => String(n).padStart(2, '0')

/** Date -> 'YYYY-MM-DD' (no fuso local). */
export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** 'YYYY-MM-DD' -> Date local. */
export const parseISODate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Soma (ou subtrai, se negativo) dias a uma data, sem alterar a original. */
export const addDays = (date, days) => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

/** Retorna a segunda-feira da semana da data informada. */
export const startOfWeek = (date) => {
  const dayOfWeek = date.getDay() // 0 = domingo
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  return addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), diffToMonday)
}

/** Formata 'YYYY-MM-DD' como 'dd/mm/aaaa'. */
export const formatDateBR = (iso) => parseISODate(iso).toLocaleDateString('pt-BR')

/**
 * Soma meses a uma data mantendo o "dia do mês" quando possível.
 * Se o mês de destino for menor (ex.: dia 31 -> fevereiro), usa o último dia dele.
 * Importante: sempre calcule a partir da data ORIGINAL, não da anterior,
 * senão o ajuste de fevereiro "vazaria" para os meses seguintes.
 */
export const addMonths = (date, months) => {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDayOfTarget = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDayOfTarget))
  return target
}
