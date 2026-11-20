// Testes de compromissos que se repetem, de concluídos e de lançamentos semanais. Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_ALERT_SETTINGS } from '../constants.js'
import { expandAppointments, nextOccurrence, occurrenceDates, toggleDoneDate } from './agenda.js'
import { buildAlerts } from './alerts.js'
import { expandTransaction } from './finance.js'
import { sanitizeAgenda, sanitizeFinance } from './sanitize.js'

const ap = (extra) => ({ id: 'a', title: 'Academia', date: '2026-11-03', time: '', location: '', notes: '', alert: true, ...extra })

test('compromisso sem repetição (e os antigos, sem o campo) acontece só no dia', () => {
  assert.deepEqual(occurrenceDates(ap(), '2026-11-01', '2026-12-31'), ['2026-11-03'])
  assert.deepEqual(occurrenceDates(ap({ repeat: 'none' }), '2026-11-04', '2026-12-31'), [])
})

test('repete toda semana, todo dia, todo mês e todo ano', () => {
  assert.deepEqual(occurrenceDates(ap({ repeat: 'weekly' }), '2026-11-01', '2026-11-30'), ['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24'])
  assert.deepEqual(occurrenceDates(ap({ repeat: 'daily' }), '2027-01-01', '2027-01-03'), ['2027-01-01', '2027-01-02', '2027-01-03'])
  // Dia 31 cai no último dia dos meses mais curtos, sem escorregar.
  assert.deepEqual(occurrenceDates(ap({ date: '2026-01-31', repeat: 'monthly' }), '2026-02-01', '2026-04-30'), ['2026-02-28', '2026-03-31', '2026-04-30'])
  assert.deepEqual(occurrenceDates(ap({ date: '2020-11-18', repeat: 'yearly' }), '2026-01-01', '2027-12-31'), ['2026-11-18', '2027-11-18'])
  // Nada antes do primeiro dia.
  assert.deepEqual(occurrenceDates(ap({ repeat: 'weekly' }), '2026-10-01', '2026-11-05'), ['2026-11-03'])
})

test('concluído vale só para o dia marcado, e a próxima vez pula os concluídos', () => {
  const weekly = ap({ repeat: 'weekly' })
  const done = { ...weekly, doneDates: toggleDoneDate(weekly, '2026-11-17') }
  assert.deepEqual(done.doneDates, ['2026-11-17'])
  assert.deepEqual(
    expandAppointments([done], '2026-11-10', '2026-11-24').map((o) => [o.date, o.done, o.seriesDate]),
    [
      ['2026-11-10', false, '2026-11-03'],
      ['2026-11-17', true, '2026-11-03'],
      ['2026-11-24', false, '2026-11-03'],
    ],
  )
  assert.equal(nextOccurrence(weekly, '2026-11-17'), '2026-11-17')
  assert.equal(nextOccurrence(done, '2026-11-17'), '2026-11-24')
  assert.deepEqual(toggleDoneDate(done, '2026-11-17'), [])
  // Horário de hoje que já passou: vale a próxima semana.
  assert.equal(nextOccurrence(ap({ repeat: 'weekly', time: '08:00' }), '2026-11-17', '09:00'), '2026-11-24')
  assert.equal(nextOccurrence(ap(), '2026-11-04'), null)
})

test('alerta de compromisso semanal avisa da próxima vez', () => {
  const settings = { ...DEFAULT_ALERT_SETTINGS, agenda: { enabled: true, time: '08:00', offsets: [0] } }
  const base = { tasks: [], payables: [], receivables: [], settings, now: new Date(2026, 10, 17, 9, 0) }
  const [alert] = buildAlerts({ ...base, appointments: [ap({ repeat: 'weekly', time: '18:00' })] }).filter((a) => a.type === 'agenda')
  assert.equal(alert.id, 'agenda:a:2026-11-17:0')
  const none = buildAlerts({ ...base, appointments: [ap({ repeat: 'weekly', time: '18:00', doneDates: ['2026-11-17'] })] })
  assert.equal(none.filter((a) => a.type === 'agenda').length, 0)
})

test('lançamento fixo toda semana repete a cada 7 dias', () => {
  const t = { id: 't', type: 'expense', amount: 50, category: 'Mercado', date: '2026-11-02', recurrence: 'weekly', installments: 1 }
  const dates = expandTransaction(t, new Date(2026, 10, 30)).map((o) => o.date)
  assert.deepEqual(dates, ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'])
})

test('a leitura dos dados aceita os campos novos e descarta valores estranhos', () => {
  const ok = ap({ repeat: 'weekly', doneDates: ['2026-11-10'] })
  assert.equal(sanitizeAgenda({ appointments: [ok, ap({ id: 'b', repeat: 'hourly' }), ap({ id: 'c', doneDates: ['ontem'] })] }).appointments.length, 1)
  const weekly = { id: 't', type: 'income', amount: 10, category: 'Salário', date: '2026-11-02', recurrence: 'weekly' }
  assert.equal(sanitizeFinance({ transactions: [weekly] }).transactions.length, 1)
})

test('abas do check-in: tarefas antigas ficam na Geral e a leitura aceita abas e detalhes', async () => {
  const { taskList } = await import('./habits.js')
  const { sanitizeTasks } = await import('./sanitize.js')
  assert.equal(taskList({ id: 'x' }), 'geral')
  assert.equal(taskList({ id: 'x', list: 'treino' }), 'treino')
  const task = { id: 't', title: 'Supino', recurrence: 'weekly', days: [1], date: '2026-11-16', list: 'treino', details: '4 x 12 · 20 kg' }
  const clean = sanitizeTasks({ tasks: [task, { ...task, id: 'u', list: 5 }], lists: [{ id: 'a', name: 'Estudos' }, { id: 'b' }] })
  assert.deepEqual(clean.tasks.map((t) => t.id), ['t'])
  assert.deepEqual(clean.lists, [{ id: 'a', name: 'Estudos' }])
})
