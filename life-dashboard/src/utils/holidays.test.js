// Testes dos feriados nacionais. Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toISODate } from './dates.js'
import { easter, holidayOn, holidaysOf } from './holidays.js'

test('calcula o domingo de Páscoa', () => {
  const cases = { 2000: '2000-04-23', 2019: '2019-04-21', 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2038: '2038-04-25' }
  for (const [year, iso] of Object.entries(cases)) assert.equal(toISODate(easter(Number(year))), iso, year)
})

test('lista os feriados nacionais de 2026, com os móveis', () => {
  const list = Object.entries(holidaysOf(2026))
    .sort()
    .map(([iso, h]) => [iso, h.name, h.kind])
  assert.deepEqual(list, [
    ['2026-01-01', 'Confraternização Universal', 'holiday'],
    ['2026-02-16', 'Carnaval', 'optional'],
    ['2026-02-17', 'Carnaval', 'optional'],
    ['2026-04-03', 'Sexta-feira Santa', 'holiday'],
    ['2026-04-21', 'Tiradentes', 'holiday'],
    ['2026-05-01', 'Dia do Trabalho', 'holiday'],
    ['2026-06-04', 'Corpus Christi', 'optional'],
    ['2026-09-07', 'Independência do Brasil', 'holiday'],
    ['2026-10-12', 'Nossa Senhora Aparecida', 'holiday'],
    ['2026-11-02', 'Finados', 'holiday'],
    ['2026-11-15', 'Proclamação da República', 'holiday'],
    ['2026-11-20', 'Consciência Negra', 'holiday'],
    ['2026-12-25', 'Natal', 'holiday'],
  ])
})

test('Consciência Negra só é feriado nacional desde 2024', () => {
  assert.equal(holidayOn('2023-11-20'), null)
  assert.equal(holidayOn('2024-11-20').name, 'Consciência Negra')
})

test('Sexta-feira Santa em 21/04 mostra os dois nomes', () => {
  assert.deepEqual(holidayOn('2000-04-21'), { name: 'Tiradentes e Sexta-feira Santa', kind: 'holiday' })
  assert.equal(holidayOn('2026-11-30'), null)
})
