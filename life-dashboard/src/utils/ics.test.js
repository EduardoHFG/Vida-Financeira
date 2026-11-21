// Testes do formato iCal (Google Agenda). Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildICS, expandICS, isGoogleIcsUrl, parseICS } from './ics.js'

const SAMPLE = [
  'BEGIN:VCALENDAR',
  'BEGIN:VEVENT',
  'UID:um@google.com',
  'DTSTART:20261121T130000Z', // 10:00 em São Paulo
  'SUMMARY:Dentista\\, retorno',
  'LOCATION:Rua A',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:dia@google.com',
  'DTSTART;VALUE=DATE:20261125',
  'SUMMARY:Aniversário da Ana',
  'RRULE:FREQ=YEARLY',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:semana@google.com',
  'DTSTART;TZID=America/Sao_Paulo:20261102T190000',
  'SUMMARY:Inglês',
  'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261130T235959Z',
  'EXDATE;TZID=America/Sao_Paulo:20261111T190000',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:semana@google.com',
  'RECURRENCE-ID;TZID=America/Sao_Paulo:20261118T190000',
  'DTSTART;TZID=America/Sao_Paulo:20261119T200000',
  'SUMMARY:Inglês (remarcado)',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:cancelado@google.com',
  'DTSTART:20261122T120000Z',
  'SUMMARY:Cancelado',
  'STATUS:CANCELLED',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

test('só aceita o endereço iCal do próprio Google Agenda', () => {
  assert.ok(isGoogleIcsUrl('https://calendar.google.com/calendar/ical/fulano%40gmail.com/private-abc123/basic.ics'))
  assert.ok(!isGoogleIcsUrl('https://evil.com/calendar/ical/x/private-abc/basic.ics'))
  assert.ok(!isGoogleIcsUrl('http://calendar.google.com/calendar/ical/x/private-abc/basic.ics'))
  assert.ok(!isGoogleIcsUrl('https://calendar.google.com/calendar/ical/x/private-abc/basic.ics?x=http://169.254.169.254'))
})

test('lê eventos, fusos, repetições, exceções e remarcações do Google', () => {
  const events = expandICS(parseICS(SAMPLE), '2026-11-01', '2026-11-30', 'America/Sao_Paulo')
  assert.deepEqual(
    events.map((e) => [e.date, e.time, e.title]),
    [
      ['2026-11-02', '19:00', 'Inglês'],
      ['2026-11-04', '19:00', 'Inglês'],
      ['2026-11-09', '19:00', 'Inglês'],
      ['2026-11-16', '19:00', 'Inglês'],
      ['2026-11-19', '20:00', 'Inglês (remarcado)'],
      ['2026-11-21', '10:00', 'Dentista, retorno'],
      ['2026-11-23', '19:00', 'Inglês'],
      ['2026-11-25', '', 'Aniversário da Ana'],
      ['2026-11-25', '19:00', 'Inglês'],
      ['2026-11-30', '19:00', 'Inglês'],
    ],
  )
  // Aniversário anual aparece no ano seguinte também.
  assert.equal(expandICS(parseICS(SAMPLE), '2027-11-01', '2027-11-30').filter((e) => e.title === 'Aniversário da Ana').length, 1)
})

test('hábito diário de anos atrás ainda aparece hoje', () => {
  const ics = 'BEGIN:VEVENT\nUID:x\nDTSTART;VALUE=DATE:20100101\nRRULE:FREQ=DAILY\nSUMMARY:Remédio\nEND:VEVENT'
  assert.deepEqual(expandICS(parseICS(ics), '2026-11-20', '2026-11-21').map((e) => e.date), ['2026-11-20', '2026-11-21'])
})

test('gera o arquivo da agenda do site para o Google assinar', () => {
  const ics = buildICS(
    [
      { id: 'a', title: 'Academia; perna', date: '2026-11-21', time: '07:30', location: '', notes: '', repeat: 'weekly' },
      { id: 'b', title: 'Prova', date: '2026-11-24', time: '' },
    ],
    { now: new Date('2026-11-21T12:00:00Z') },
  )
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'))
  assert.match(ics, /DTSTART;TZID=America\/Sao_Paulo:20261121T073000/)
  assert.match(ics, /DTEND;TZID=America\/Sao_Paulo:20261121T083000/)
  assert.match(ics, /RRULE:FREQ=WEEKLY/)
  assert.match(ics, /SUMMARY:Academia\\; perna/)
  assert.match(ics, /DTSTART;VALUE=DATE:20261124\r\nDTEND;VALUE=DATE:20261125/)
  // E o próprio leitor entende o que foi gerado.
  const back = expandICS(parseICS(ics), '2026-11-21', '2026-11-28')
  assert.deepEqual(back.map((e) => [e.date, e.time, e.title]), [
    ['2026-11-21', '07:30', 'Academia; perna'],
    ['2026-11-24', '', 'Prova'],
    ['2026-11-28', '07:30', 'Academia; perna'],
  ])
})
