// Testes dos avisos. Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_ALERT_SETTINGS } from '../constants.js'
import { buildAlerts, deliveryKey, isSnoozed, TEST_ALERTS } from './alerts.js'
import { lastNoteBefore, noteOn } from './habits.js'

const settings = { ...DEFAULT_ALERT_SETTINGS, checkin: { ...DEFAULT_ALERT_SETTINGS.checkin, enabled: false } }
const base = { tasks: [], payables: [], receivables: [], settings }
const dentista = { id: 'd', title: 'Dentista', date: '2026-12-03', time: '15:00', location: 'Centro' }
const agendaAt = (hm, extra = {}) =>
  buildAlerts({ ...base, ...extra, appointments: [dentista], now: new Date(`2026-12-03T${hm}:00`) }).filter((a) => a.type === 'agenda')

test('lembra pouco antes de um compromisso com horário', () => {
  // De manhã: o aviso normal do dia.
  assert.deepEqual(agendaAt('09:00').map((a) => a.id), ['agenda:d:2026-12-03:0'])
  // 25 minutos antes: o lembrete de 30 min toma o lugar do aviso do dia.
  const [soon] = agendaAt('14:35')
  assert.equal(soon.id, 'agenda:d:2026-12-03:m30')
  assert.equal(soon.body, 'Começa em 25 min · às 15:00 · Centro')
  // Com 1 h e 30 min ligados, vale o mais próximo já atingido.
  const both = { settings: { ...settings, agenda: { ...settings.agenda, minutes: [60, 30] } } }
  assert.equal(agendaAt('14:10', both)[0].id, 'agenda:d:2026-12-03:m60')
  assert.equal(agendaAt('14:40', both)[0].id, 'agenda:d:2026-12-03:m30')
  assert.equal(agendaAt('14:10', both)[0].body, 'Começa em 50 min · às 15:00 · Centro')
  // Depois do horário, some.
  assert.deepEqual(agendaAt('15:05'), [])
  // Desligado: só o aviso do dia.
  const off = { settings: { ...settings, agenda: { ...settings.agenda, minutes: [] } } }
  assert.equal(agendaAt('14:35', off)[0].id, 'agenda:d:2026-12-03:0')
})

test('aviso adiado some até a hora e volta com chave nova', () => {
  const alert = { id: 'payable:x:2026-12-05:1' }
  const until = Date.UTC(2026, 11, 3, 18)
  assert.equal(isSnoozed(alert, { [alert.id]: until }, until - 1), true)
  assert.equal(isSnoozed(alert, { [alert.id]: until }, until + 1), false)
  assert.equal(isSnoozed(alert, {}, until), false)
  assert.equal(deliveryKey(alert, {}), alert.id)
  assert.equal(deliveryKey(alert, { [alert.id]: until }), `${alert.id}~${until}`)
})

test('comentário do dia e o da última vez', () => {
  const task = { notes: { '2026-11-28': '40 kg', '2026-12-01': '42,5 kg', '2026-12-05': 'futuro' } }
  assert.equal(noteOn(task, '2026-12-01'), '42,5 kg')
  assert.equal(noteOn(task, '2026-12-02'), '')
  assert.deepEqual(lastNoteBefore(task, '2026-12-03'), { date: '2026-12-01', text: '42,5 kg' })
  assert.equal(lastNoteBefore(task, '2026-11-28'), null)
  assert.equal(lastNoteBefore({}, '2026-12-03'), null)
})

test('o teste das notificações tem um exemplo de cada tipo de aviso', () => {
  assert.deepEqual(TEST_ALERTS.map((t) => t.rule).sort(), Object.keys(DEFAULT_ALERT_SETTINGS).sort())
})
