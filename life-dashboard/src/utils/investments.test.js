// Testes da evolução dos investimentos (histórico dia a dia). Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_HISTORY, historyOf, investmentTimeline, recordPoint, timelineSummary } from './investments.js'
import { sanitizeInvestments } from './sanitize.js'

const p = (date, invested, current) => ({ date, invested, current })

test('investimento antigo, sem histórico, começa no dia da última atualização', () => {
  const old = { id: 'a', name: 'CDB', invested: 1000, current: 1010, updatedAt: new Date(2026, 10, 5, 15).toISOString() }
  assert.deepEqual(historyOf(old), [p('2026-11-05', 1000, 1010)])
  assert.deepEqual(historyOf({ id: 'b', name: 'x', invested: 1, current: 1 }), [])
})

test('um ponto por dia: a segunda atualização do dia troca a primeira', () => {
  let h = recordPoint([], p('2026-11-10', 1000, 1000))
  h = recordPoint(h, p('2026-11-11', 1000, 1005))
  h = recordPoint(h, p('2026-11-11', 1000, 1007))
  assert.deepEqual(h, [p('2026-11-10', 1000, 1000), p('2026-11-11', 1000, 1007)])
})

test('dia sem mudança não ganha ponto (e voltar ao valor de ontem apaga o ponto de hoje)', () => {
  const h = [p('2026-11-10', 1000, 1000)]
  assert.deepEqual(recordPoint(h, p('2026-11-12', 1000, 1000)), h)
  const withToday = recordPoint(h, p('2026-11-12', 1000, 1004))
  assert.deepEqual(recordPoint(withToday, p('2026-11-12', 1000, 1000)), h)
})

test('o histórico guarda no máximo MAX_HISTORY pontos (some o mais antigo)', () => {
  const h = Array.from({ length: MAX_HISTORY }, (_, i) => p(new Date(Date.UTC(2020, 0, 1 + i)).toISOString().slice(0, 10), 1, i))
  const next = recordPoint(h, p('2030-01-01', 1, -1))
  assert.equal(next.length, MAX_HISTORY)
  assert.equal(next.at(-1).date, '2030-01-01')
  assert.equal(next[0].date, h[1].date)
})

test('rendimento entre atualizações não conta o aporte', () => {
  const points = investmentTimeline([p('2026-11-01', 1000, 1000), p('2026-11-04', 1000, 1012), p('2026-11-06', 1500, 1515.5)])
  assert.deepEqual(
    points.map(({ gain, change, contributed, days }) => ({ gain, change, contributed, days })),
    [
      { gain: 0, change: 0, contributed: 0, days: 0 },
      { gain: 12, change: 12, contributed: 0, days: 3 },
      { gain: 15.5, change: 3.5, contributed: 500, days: 2 },
    ],
  )
  const summary = timelineSummary(points)
  assert.equal(summary.earned, 15.5)
  assert.equal(summary.days, 5)
  assert.equal(summary.perDay, 3.1)
  assert.equal(timelineSummary([]), null)
})

test('leitura segura: histórico estragado não derruba o investimento', () => {
  const inv = { id: 'a', name: 'CDB', invested: 10, current: 11 }
  const saved = {
    investments: [
      { ...inv, history: [p('2026-11-02', 10, 11), { date: 'ontem', invested: 1, current: 1 }, p('2026-11-01', 10, 10), p('2026-11-02', 10, 12)] },
      { ...inv, id: 'b', history: 'quebrado' },
      { ...inv, id: 'c' },
    ],
  }
  const { investments } = sanitizeInvestments(saved)
  assert.deepEqual(investments[0].history, [p('2026-11-01', 10, 10), p('2026-11-02', 10, 12)])
  assert.equal('history' in investments[1], false)
  assert.deepEqual(investments[2], { ...inv, id: 'c' })
  assert.deepEqual(sanitizeInvestments({}), {})
})
