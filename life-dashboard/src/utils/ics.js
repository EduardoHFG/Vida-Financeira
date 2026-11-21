// Formato iCal (.ics), o que o Google Agenda usa para compartilhar agendas.
// - lerICS: transforma o arquivo do Google em eventos do dia a dia (com as repetições);
// - gerarICS: transforma os compromissos do site num arquivo que o Google assina.
// Roda no servidor (api/) e nos testes; não depende de nada do navegador.

/** Só aceitamos o "endereço secreto/público em formato iCal" do próprio Google (evita usar o servidor para buscar outros sites). */
export const GOOGLE_ICS_PATTERN = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[A-Za-z0-9%._@+-]+\/(private-[A-Za-z0-9]+|public)\/basic\.ics$/
export const isGoogleIcsUrl = (url) => typeof url === 'string' && url.length <= 500 && GOOGLE_ICS_PATTERN.test(url)

const pad = (n) => String(n).padStart(2, '0')
const isoOf = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const DAY = 86_400_000

// ---------------------------------------------------------------------------
// Fusos horários (sem biblioteca): converte horários de um fuso para outro.
// ---------------------------------------------------------------------------

/** Partes da data/hora de um instante (ms UTC) vistas num fuso. */
function partsIn(ms, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute }
}

const validZone = (tz) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** Instante (ms UTC) de um horário "de parede" num fuso. */
function wallToUtc({ y, m, d, h, mi }, timeZone) {
  const guess = Date.UTC(y, m - 1, d, h, mi)
  const seen = partsIn(guess, timeZone)
  const offset = Date.UTC(seen.y, seen.m - 1, seen.d, seen.h, seen.mi) - guess
  return guess - offset
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

/** Junta as linhas dobradas (continuação começa com espaço) e separa nome;parâmetros:valor. */
function lines(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const colon = line.indexOf(':')
      if (colon < 0) return null
      const [name, ...params] = line.slice(0, colon).split(';')
      return { name: name.toUpperCase(), params: Object.fromEntries(params.map((p) => p.split('=')).map(([k, v]) => [k.toUpperCase(), v])), value: line.slice(colon + 1) }
    })
    .filter(Boolean)
}

const unescapeText = (v) => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')

/** DTSTART e parecidos: { date: {y,m,d}, time: {h,mi} | null, utc, tzid }. */
function parseDate(prop) {
  const v = prop.value.trim()
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v)
  if (!m) return null
  const date = { y: +m[1], m: +m[2], d: +m[3] }
  if (prop.params.VALUE === 'DATE' || !m[4]) return { date, time: null }
  return { date, time: { h: +m[4], mi: +m[5] }, utc: Boolean(m[7]), tzid: prop.params.TZID?.replace(/^"|"$/g, '') }
}

/** Lê o arquivo e devolve os eventos (ainda sem expandir as repetições). */
export function parseICS(text) {
  const events = []
  let current = null
  for (const line of lines(text)) {
    if (line.name === 'BEGIN' && line.value === 'VEVENT') current = { exdates: [] }
    else if (line.name === 'END' && line.value === 'VEVENT') {
      if (current?.start && current.status !== 'CANCELLED') events.push(current)
      current = null
    } else if (current) {
      if (line.name === 'UID') current.uid = line.value
      else if (line.name === 'SUMMARY') current.title = unescapeText(line.value)
      else if (line.name === 'LOCATION') current.location = unescapeText(line.value)
      else if (line.name === 'STATUS') current.status = line.value.toUpperCase()
      else if (line.name === 'DTSTART') current.start = parseDate(line)
      else if (line.name === 'RRULE') current.rrule = Object.fromEntries(line.value.split(';').map((p) => p.split('=')))
      else if (line.name === 'EXDATE') for (const v of line.value.split(',')) current.exdates.push(parseDate({ ...line, value: v }))
      else if (line.name === 'RECURRENCE-ID') current.recurrenceId = parseDate(line)
    }
  }
  return events
}

const WEEKDAY = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }

/** Datas (no fuso do próprio evento) geradas pela regra de repetição, a partir do início. */
function* ruleDates(start, rule, fromISO, limitISO) {
  const freq = rule.FREQ
  const interval = Math.max(1, Number(rule.INTERVAL) || 1)
  const count = Number(rule.COUNT) || Infinity
  const until = rule.UNTIL ? `${rule.UNTIL.slice(0, 4)}-${rule.UNTIL.slice(4, 6)}-${rule.UNTIL.slice(6, 8)}` : null
  const byDay = rule.BYDAY ? rule.BYDAY.split(',').map((d) => ({ n: Number(d.slice(0, -2)) || 0, wd: WEEKDAY[d.slice(-2)] })) : null
  const startMs = Date.UTC(start.y, start.m - 1, start.d)
  let emitted = 0
  const emit = (ms) => {
    const dt = new Date(ms)
    return isoOf(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
  }
  const ok = (iso) => iso >= emit(startMs) && (!until || iso <= until)

  // Sem COUNT, pula direto para perto do período pedido (um hábito diário de anos atrás não estoura o limite).
  let first = 0
  if (count === Infinity) {
    const days = Math.floor((Date.parse(`${fromISO}T00:00:00Z`) - startMs) / DAY)
    if (days > 0) {
      if (freq === 'DAILY') first = Math.floor(days / interval) - 1
      else if (freq === 'WEEKLY') first = Math.floor(days / (7 * interval)) - 1
      else if (freq === 'MONTHLY') first = Math.floor(days / 31 / interval) - 1
      else if (freq === 'YEARLY') first = Math.floor(days / 366 / interval) - 1
    }
  }
  for (let i = Math.max(0, first), guard = 0; guard < 3000; i++, guard++) {
    let candidates = []
    if (freq === 'DAILY') candidates = [startMs + i * interval * DAY]
    else if (freq === 'WEEKLY') {
      const weekStart = startMs + i * interval * 7 * DAY - new Date(startMs).getUTCDay() * DAY
      const days = byDay ? byDay.map((b) => b.wd) : [new Date(startMs).getUTCDay()]
      candidates = [...new Set(days)].sort((a, b) => a - b).map((wd) => weekStart + wd * DAY)
    } else if (freq === 'MONTHLY' || freq === 'YEARLY') {
      const step = freq === 'MONTHLY' ? interval : 12 * interval
      const y = start.y + Math.floor((start.m - 1 + i * step) / 12)
      const m = ((start.m - 1 + i * step) % 12) + 1
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
      if (byDay && freq === 'MONTHLY') {
        // Ex.: 2MO = segunda segunda-feira; -1FR = última sexta.
        for (const b of byDay) {
          const all = []
          for (let d = 1; d <= last; d++) if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === b.wd) all.push(d)
          const pick = b.n > 0 ? all[b.n - 1] : b.n < 0 ? all[all.length + b.n] : null
          if (pick) candidates.push(Date.UTC(y, m - 1, pick))
        }
        candidates.sort((a, b) => a - b)
      } else {
        const day = Number(rule.BYMONTHDAY) || start.d
        if (day <= last) candidates = [Date.UTC(y, m - 1, day)]
      }
    } else {
      yield emit(startMs) // regra desconhecida: só a primeira vez
      return
    }
    for (const ms of candidates) {
      const iso = emit(ms)
      if (!ok(iso)) continue
      if (until && iso > until) return
      if (iso > limitISO) return
      yield iso
      if (++emitted >= count) return
    }
    if (until && emit(candidates.at(-1) ?? startMs) > until) return
  }
}

/** Converte data/hora do evento para o fuso de quem vê: { date: 'YYYY-MM-DD', time: 'HH:MM' | '' }. */
function toLocal(dateISO, time, ev, timeZone) {
  if (!time) return { date: dateISO, time: '' }
  const [y, m, d] = dateISO.split('-').map(Number)
  const wall = { y, m, d, h: time.h, mi: time.mi }
  const zone = ev.utc ? 'UTC' : ev.tzid && validZone(ev.tzid) ? ev.tzid : timeZone
  const p = partsIn(wallToUtc(wall, zone), timeZone)
  return { date: isoOf(p.y, p.m, p.d), time: `${pad(p.h)}:${pad(p.mi)}` }
}

/**
 * Eventos do Google prontos para a agenda do site, entre duas datas (no fuso de quem vê).
 * Cada um: { id, title, date, time, location }.
 */
export function expandICS(events, fromISO, toISO, timeZone = 'America/Sao_Paulo') {
  const tz = validZone(timeZone) ? timeZone : 'America/Sao_Paulo'
  // Repetições alteradas no Google vêm como eventos à parte (RECURRENCE-ID) e substituem a original.
  const overridden = new Set(events.filter((e) => e.recurrenceId).map((e) => `${e.uid}|${isoOf(e.recurrenceId.date.y, e.recurrenceId.date.m, e.recurrenceId.date.d)}`))
  const out = []
  const limit = toISODateUTC(Date.parse(`${toISO}T00:00:00Z`) + 2 * DAY)
  for (const ev of events) {
    const s = ev.start
    const startISO = isoOf(s.date.y, s.date.m, s.date.d)
    const excluded = new Set(ev.exdates.filter(Boolean).map((x) => isoOf(x.date.y, x.date.m, x.date.d)))
    const dates = ev.rrule && !ev.recurrenceId ? ruleDates(s.date, ev.rrule, fromISO, limit) : [startISO]
    for (const iso of dates) {
      if (excluded.has(iso) || (ev.rrule && overridden.has(`${ev.uid}|${iso}`))) continue
      const local = toLocal(iso, s.time, { utc: s.utc, tzid: s.tzid }, tz)
      if (local.date < fromISO || local.date > toISO) continue
      out.push({ id: `g:${ev.uid ?? startISO}:${local.date}`, title: ev.title || '(sem título)', date: local.date, time: local.time, location: ev.location ?? '' })
    }
  }
  return out.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
}

function toISODateUTC(ms) {
  const d = new Date(ms)
  return isoOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

// ---------------------------------------------------------------------------
// Geração (agenda do site para o Google)
// ---------------------------------------------------------------------------

const escapeText = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** Linhas de até 75 caracteres, como pede o formato. */
const fold = (line) => line.match(/.{1,74}/gu)?.join('\r\n ') ?? line

const RRULE = { daily: 'FREQ=DAILY', weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY', yearly: 'FREQ=YEARLY' }

/** Arquivo .ics com os compromissos do site (o Google Agenda assina este endereço). */
export function buildICS(appointments, { timeZone = 'America/Sao_Paulo', now = new Date() } = {}) {
  const tz = validZone(timeZone) ? timeZone : 'America/Sao_Paulo'
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vida Financeira//Agenda//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Vida Financeira', `X-WR-TIMEZONE:${tz}`]
  for (const a of appointments) {
    const day = a.date.replace(/-/g, '')
    out.push('BEGIN:VEVENT', `UID:${a.id}@vida-financeira`, `DTSTAMP:${stamp}`)
    if (a.time) {
      const [h, mi] = a.time.split(':').map(Number)
      const end = new Date(Date.UTC(2000, 0, 1, h + 1, mi))
      const endDay = end.getUTCDate() > 1 ? new Date(Date.parse(`${a.date}T00:00:00Z`) + DAY).toISOString().slice(0, 10).replace(/-/g, '') : day
      out.push(`DTSTART;TZID=${tz}:${day}T${pad(h)}${pad(mi)}00`, `DTEND;TZID=${tz}:${endDay}T${pad(end.getUTCHours())}${pad(end.getUTCMinutes())}00`)
    } else {
      const next = new Date(Date.parse(`${a.date}T00:00:00Z`) + DAY).toISOString().slice(0, 10).replace(/-/g, '')
      out.push(`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`)
    }
    if (RRULE[a.repeat]) out.push(`RRULE:${RRULE[a.repeat]}`)
    out.push(`SUMMARY:${escapeText(a.title)}`)
    if (a.location) out.push(`LOCATION:${escapeText(a.location)}`)
    if (a.notes) out.push(`DESCRIPTION:${escapeText(a.notes)}`)
    out.push('END:VEVENT')
  }
  out.push('END:VCALENDAR')
  return out.map(fold).join('\r\n') + '\r\n'
}
