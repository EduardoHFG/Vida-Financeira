import { addDays, toISODate } from './dates.js'

/*
  Feriados nacionais do Brasil, calculados para qualquer ano (nada é gravado).
  - kind 'holiday': feriado nacional por lei.
  - kind 'optional': ponto facultativo nacional (Carnaval e Corpus Christi), folga na maioria dos lugares.
  Feriados estaduais e municipais não entram: mudam de cidade para cidade.
*/

const FIXED = [
  ['01-01', 'Confraternização Universal'],
  ['04-21', 'Tiradentes'],
  ['05-01', 'Dia do Trabalho'],
  ['09-07', 'Independência do Brasil'],
  ['10-12', 'Nossa Senhora Aparecida'],
  ['11-02', 'Finados'],
  ['11-15', 'Proclamação da República'],
  ['11-20', 'Consciência Negra', 2024], // feriado nacional desde 2024 (Lei 14.759/2023)
  ['12-25', 'Natal'],
]

/** Domingo de Páscoa do ano (calendário gregoriano, algoritmo de Meeus/Jones/Butcher). */
export function easter(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

const cache = new Map()

/** { 'YYYY-MM-DD': { name, kind } } com os feriados do ano. */
export function holidaysOf(year) {
  if (cache.has(year)) return cache.get(year)
  const map = {}
  for (const [md, name, since] of FIXED) if (!since || year >= since) map[`${year}-${md}`] = { name, kind: 'holiday' }
  const sunday = easter(year)
  const moving = [
    [-48, 'Carnaval', 'optional'],
    [-47, 'Carnaval', 'optional'],
    [-2, 'Sexta-feira Santa', 'holiday'],
    [60, 'Corpus Christi', 'optional'],
  ]
  for (const [offset, name, kind] of moving) {
    const iso = toISODate(addDays(sunday, offset))
    // A Sexta-feira Santa às vezes cai em 21/04 (ex.: 2000): os dois nomes aparecem.
    map[iso] = map[iso] ? { name: `${map[iso].name} e ${name}`, kind: 'holiday' } : { name, kind }
  }
  cache.set(year, map)
  return map
}

/** Feriado do dia (ou null). */
export const holidayOn = (iso) => holidaysOf(Number(iso.slice(0, 4)))[iso] ?? null

/** Texto curto do tipo, para mostrar na tela. */
export const holidayKindLabel = (holiday) => (holiday.kind === 'holiday' ? 'Feriado nacional' : 'Ponto facultativo')
