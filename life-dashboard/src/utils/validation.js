import { parseISODate, toISODate } from './dates.js'

// Regras de validação usadas nos formulários e na leitura dos dados salvos.

/** Limites de tamanho e de valores. */
export const LIMITS = {
  title: 120, // títulos de tarefas e compromissos
  text: 200, // descrições, nomes de pessoas e categorias
  notes: 1000, // observações
  name: 60, // nomes curtos (seu nome, benefício, divisão)
  maxAmount: 999_999_999.99,
  minInstallments: 2,
  maxInstallments: 120,
}

/** 'YYYY-MM-DD' de verdade (rejeita 2026-02-31) entre 1900 e 2100. */
export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const year = Number(value.slice(0, 4))
  return year >= 1900 && year <= 2100 && toISODate(parseISODate(value)) === value
}

/** 'HH:MM' válido, ou vazio (horário opcional). */
export const isValidTime = (value) => value === '' || (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value))

/** Valor em reais: número finito, positivo (ou zero, se permitido) e dentro do limite. */
export function isValidAmount(value, { allowZero = false } = {}) {
  if (value === '' || value == null) return false
  const number = Number(value)
  return Number.isFinite(number) && (allowZero ? number >= 0 : number > 0) && number <= LIMITS.maxAmount
}

/** Quantidade de parcelas entre 2 e 120. */
export function isValidInstallments(value) {
  const number = Number(value)
  return Number.isInteger(number) && number >= LIMITS.minInstallments && number <= LIMITS.maxInstallments
}

/** Texto com conteúdo (ignora espaços). */
export const isFilled = (value) => typeof value === 'string' && value.trim().length > 0
