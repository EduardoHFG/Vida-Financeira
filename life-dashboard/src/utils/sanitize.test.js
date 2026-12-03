// Testes da leitura segura dos dados salvos. Rode com: npm test
// Usa o executor de testes que já vem no Node (node --test), sem dependências.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeWith, sanitizeAlerts, sanitizeBills, sanitizeFinance, sanitizePlan, sanitizeProfile, sanitizeTasks } from './sanitize.js'

test('mantém tarefas de todas as versões do app', () => {
  const tasks = [
    // primeira versão: sem recurrence nem date
    { id: 'a', title: 'Antiga', category: 'Casa', priority: 'medium', completed: false, createdAt: '2026-11-01T10:00:00.000Z' },
    // hábito semanal da versão atual
    { id: 'b', title: 'Ler', category: 'Estudos', priority: 'low', recurrence: 'weekly', days: [1, 3], date: '2026-11-02', completions: { '2026-11-04': true } },
  ]
  assert.deepEqual(sanitizeTasks({ tasks }).tasks, tasks)
})

test('descarta só os itens inválidos e não altera os válidos', () => {
  const valid = { id: 't1', type: 'expense', amount: 10, category: 'Lazer', date: '2026-11-09', description: 'Cinema' }
  const result = sanitizeFinance({ transactions: [valid, { id: 'x', amount: 'muito' }, null, 'texto'] })
  assert.deepEqual(result.transactions, [valid])
})

test('aceita transações antigas sem recurrence e rejeita datas impossíveis', () => {
  const old = { id: 'o', type: 'income', amount: 5, category: 'Outros', date: '2026-01-31' }
  const result = sanitizeFinance({ transactions: [old, { ...old, id: 'bad', date: '2026-02-31' }] })
  assert.deepEqual(result.transactions, [old])
})

test('aceita contas depois da migração (status "done")', () => {
  const bill = { id: 'r', from: 'Cliente', amount: 100, dueDate: '2026-11-12', status: 'done', doneAt: '2026-11-10', category: 'Freelance' }
  assert.deepEqual(sanitizeBills({ items: [bill] }).items, [bill])
})

test('campo ausente não substitui o valor padrão da store', () => {
  const merge = mergeWith(sanitizePlan)
  const current = { buckets: [{ id: 'p', name: 'Investir', percent: 20, color: 1, category: '' }] }
  assert.deepEqual(merge({}, current).buckets, current.buckets)
  assert.deepEqual(merge('corrompido', current), current)
})

test('preferências de alerta são completadas com os valores padrão', () => {
  const result = sanitizeAlerts({ agenda: { enabled: false, offsets: [1, 'x', 900] } })
  assert.equal(result.agenda.enabled, false)
  assert.deepEqual(result.agenda.offsets, [1])
  assert.equal(result.agenda.time, '08:00')
})

test('foto de perfil: aceita só imagem em base64 (ou vazia) e ignora o resto', () => {
  const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  assert.deepEqual(sanitizeProfile({ name: 'Ana', photo }), { name: 'Ana', photo })
  assert.deepEqual(sanitizeProfile({ photo: '' }), { photo: '' })
  // perfil salvo antes da foto existir continua válido
  assert.deepEqual(sanitizeProfile({ name: 'Ana' }), { name: 'Ana' })
  for (const bad of ['javascript:alert(1)', 'https://site.com/foto.jpg', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGI+', photo + '"onerror="x', 'data:image/png;base64,' + 'A'.repeat(300_000), 42]) {
    assert.equal('photo' in sanitizeProfile({ photo: bad }), false, String(bad).slice(0, 40))
  }
})

test('comentários do check-in: guarda os válidos e descarta só os estragados', () => {
  const task = { id: 'c', title: 'Supino', category: 'Saúde', priority: 'medium', recurrence: 'daily', date: '2026-11-01', completions: {} }
  const notes = { '2026-12-01': '4 x 10 com 40 kg', '2026-02-31': 'data impossível', '2026-12-02': 42, '2026-12-03': '' }
  assert.deepEqual(sanitizeTasks({ tasks: [{ ...task, notes }] }).tasks, [{ ...task, notes: { '2026-12-01': '4 x 10 com 40 kg' } }])
  // tarefa sem comentários continua igual, e comentário em formato errado não derruba a tarefa
  assert.deepEqual(sanitizeTasks({ tasks: [task] }).tasks, [task])
  assert.equal(sanitizeTasks({ tasks: [{ ...task, notes: 'texto' }] }).tasks.length, 0)
  assert.equal(sanitizeTasks({ tasks: [{ ...task, notes: { '2026-12-01': 'x'.repeat(900) } }] }).tasks[0].notes['2026-12-01'].length, 500)
})

test('alertas: lembrete antes do compromisso e avisos adiados', () => {
  const result = sanitizeAlerts({ agenda: { enabled: true, minutes: [15, 0, 'x', 9999] }, snoozed: { 'a:1': 1700000000000, b: 'x' } })
  assert.deepEqual(result.agenda.minutes, [15])
  assert.deepEqual(result.snoozed, { 'a:1': 1700000000000 })
  // regra antiga, salva antes do lembrete existir, ganha o padrão
  assert.deepEqual(sanitizeAlerts({ agenda: { enabled: true } }).agenda.minutes, [30])
})
