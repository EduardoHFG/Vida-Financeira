// Evolução de cada investimento: um ponto por dia com quanto estava aportado e quanto valia.
// Funções puras, usadas pela store e pelo gráfico de evolução.
import { daysBetween, parseISODate, toISODate } from './dates.js'

/** Máximo de pontos guardados por investimento (quase 3 anos atualizando todo dia). */
export const MAX_HISTORY = 1000

const round2 = (v) => Math.round(v * 100) / 100

/**
 * Histórico do investimento. Os criados antes desta versão não têm histórico:
 * começam com um ponto no dia da última atualização.
 */
export function historyOf(investment) {
  if (Array.isArray(investment.history) && investment.history.length > 0) return investment.history
  const updated = new Date(investment.updatedAt ?? NaN)
  if (Number.isNaN(updated.getTime())) return []
  return [{ date: toISODate(updated), invested: investment.invested, current: investment.current }]
}

/**
 * Registra os valores de um dia ({ date, invested, current }).
 * - só um ponto por dia: uma nova atualização no mesmo dia troca o ponto;
 * - se nada mudou desde o ponto anterior, o dia não ganha ponto.
 */
export function recordPoint(history, point) {
  const before = history.filter((p) => p.date < point.date)
  const after = history.filter((p) => p.date > point.date) // só existe se o relógio do aparelho voltou
  const prev = before.at(-1)
  const unchanged = prev && prev.invested === point.invested && prev.current === point.current
  return [...before, ...(unchanged ? [] : [point]), ...after].slice(-MAX_HISTORY)
}

/**
 * Pontos do gráfico, em ordem de data.
 * - gain/percent: rendimento acumulado (valor − aportado)
 * - change: quanto rendeu desde a atualização anterior (aportes não contam como rendimento)
 * - contributed: quanto foi aportado (ou retirado, se negativo) desde a atualização anterior
 * - days: dias desde a atualização anterior
 */
export function investmentTimeline(history) {
  return history.map((p, i) => {
    const prev = history[i - 1]
    const gain = round2(p.current - p.invested)
    return {
      ...p,
      time: parseISODate(p.date).getTime(),
      gain,
      percent: p.invested > 0 ? (gain / p.invested) * 100 : 0,
      change: prev ? round2(gain - (prev.current - prev.invested)) : 0,
      contributed: prev ? round2(p.invested - prev.invested) : 0,
      days: prev ? daysBetween(prev.date, p.date) : 0,
    }
  })
}

/** Do primeiro ao último ponto: quanto rendeu, em quantos dias e a média por dia. */
export function timelineSummary(points) {
  if (points.length === 0) return null
  const first = points[0]
  const last = points.at(-1)
  const days = daysBetween(first.date, last.date)
  const earned = round2(last.gain - first.gain)
  return { first, last, days, earned, perDay: days > 0 ? round2(earned / days) : 0 }
}
