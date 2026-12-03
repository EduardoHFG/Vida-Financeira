import { APPOINTMENT_REPEATS, DEFAULT_ALERT_SETTINGS } from '../constants.js'
import { MAX_NOTE } from './habits.js'
import { isGoogleIcsUrl } from './ics.js'
import { MAX_HISTORY } from './investments.js'
import { isValidISODate, isValidTime } from './validation.js'

/*
  Leitura segura dos dados salvos (LocalStorage e nuvem).
  - Itens com formato inválido são descartados; os válidos ficam exatamente como estavam.
  - Um campo ausente nos dados salvos não substitui o valor padrão da store.
  - Nada aqui muda o formato dos dados nem as chaves de armazenamento.
*/

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = (v) => typeof v === 'string'
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const optStr = (v) => v == null || isStr(v)
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max

/** Só inclui o campo se ele existir nos dados salvos; filtra os itens inválidos. */
const pickList = (saved, key, isValid) =>
  Array.isArray(saved[key]) ? { [key]: saved[key].filter((item) => isObj(item) && isValid(item)) } : {}

// ---- Validadores de cada tipo de item ----

const validTask = (t) =>
  isStr(t.id) &&
  isStr(t.title) &&
  [undefined, null, 'once', 'daily', 'weekly'].includes(t.recurrence) &&
  (t.recurrence !== 'weekly' || Array.isArray(t.days)) &&
  (t.days == null || (Array.isArray(t.days) && t.days.every((d) => isInt(d, 0, 6)))) &&
  (isValidISODate(t.date) || (t.date == null && isStr(t.createdAt))) &&
  (t.completions == null || isObj(t.completions)) &&
  optStr(t.category) &&
  optStr(t.priority) &&
  optStr(t.list) &&
  optStr(t.details) &&
  (t.notes == null || isObj(t.notes))

/** Comentários do check-in: um comentário estragado nunca derruba a tarefa; ficam só os válidos. */
function cleanNotes(task) {
  if (task.notes == null) return task
  const notes = Object.fromEntries(
    Object.entries(task.notes)
      .filter(([date, text]) => isValidISODate(date) && isStr(text) && text !== '')
      .map(([date, text]) => [date, text.slice(0, MAX_NOTE)]),
  )
  return { ...task, notes }
}

const validTransaction = (t) =>
  isStr(t.id) &&
  ['income', 'expense'].includes(t.type) &&
  isNum(t.amount) &&
  t.amount > 0 &&
  isValidISODate(t.date) &&
  isStr(t.category) &&
  optStr(t.description) &&
  [undefined, null, 'once', 'weekly', 'monthly', 'installments'].includes(t.recurrence) &&
  (t.recurrence !== 'installments' || isInt(t.installments, 1, 120))

const validInvestment = (i) => isStr(i.id) && isStr(i.name) && isNum(i.invested) && isNum(i.current)
const validHistoryPoint = (p) => isObj(p) && isValidISODate(p.date) && isNum(p.invested) && isNum(p.current)

/**
 * Histórico do investimento: um histórico estragado nunca derruba o investimento.
 * Ficam só os pontos válidos, um por dia, em ordem de data, no máximo MAX_HISTORY.
 */
function cleanHistory(investment) {
  if (investment.history == null) return investment
  const { history, ...rest } = investment
  if (!Array.isArray(history)) return rest
  const sorted = history.filter(validHistoryPoint).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return { ...rest, history: [...new Map(sorted.map((p) => [p.date, p])).values()].slice(-MAX_HISTORY) }
}

const validBill = (b) =>
  isStr(b.id) &&
  isStr(b.from) &&
  isNum(b.amount) &&
  b.amount > 0 &&
  isValidISODate(b.dueDate) &&
  ['pending', 'done'].includes(b.status) &&
  optStr(b.description) &&
  optStr(b.category) &&
  optStr(b.method) &&
  (b.doneAt == null || isValidISODate(b.doneAt))

const validAppointment = (a) =>
  isStr(a.id) &&
  isStr(a.title) &&
  isValidISODate(a.date) &&
  (a.time == null || isValidTime(a.time)) &&
  optStr(a.location) &&
  optStr(a.notes) &&
  (a.repeat == null || APPOINTMENT_REPEATS.some((r) => r.value === a.repeat)) &&
  (a.doneDates == null || (Array.isArray(a.doneDates) && a.doneDates.length <= 5000 && a.doneDates.every(isValidISODate)))

const validBenefit = (b) =>
  isStr(b.id) &&
  isStr(b.name) &&
  isNum(b.monthlyAmount) &&
  b.monthlyAmount >= 0 &&
  (b.firstCredit == null || b.firstCredit === '' || isValidISODate(b.firstCredit)) &&
  (b.initialBalance == null || isNum(b.initialBalance))

const validEntry = (e) =>
  isStr(e.id) && isStr(e.benefitId) && ['spend', 'credit'].includes(e.type) && isNum(e.amount) && e.amount > 0 && isValidISODate(e.date)

const validCard = (c) => isStr(c.id) && isStr(c.name) && isNum(c.limit) && c.limit >= 0 && isInt(c.closingDay, 1, 31) && isInt(c.dueDay, 1, 31)

const validPurchase = (p) =>
  isStr(p.id) && isStr(p.cardId) && optStr(p.description) && isNum(p.amount) && p.amount > 0 && isStr(p.category) && isValidISODate(p.date) && isInt(p.installments, 1, 48)

const validPayment = (p) =>
  isStr(p.id) && isStr(p.cardId) && isStr(p.month) && /^\d{4}-\d{2}$/.test(p.month) && isNum(p.amount) && p.amount > 0 && isValidISODate(p.date) && optStr(p.transactionId)

const validLimit = (l) => isStr(l.id) && isStr(l.category) && isNum(l.amount) && l.amount > 0

const validGoal = (g) => isStr(g.id) && isStr(g.name) && isNum(g.target) && g.target > 0 && isNum(g.saved) && g.saved >= 0 && isValidISODate(g.deadline)

const validBucket = (b) => isStr(b.id) && isStr(b.name) && isNum(b.percent) && b.percent >= 0 && b.percent <= 100 && Number.isInteger(b.color) && isStr(b.category)

// ---- Uma função por store (recebe os dados salvos, devolve só o que é válido) ----

const validTaskList = (l) => isStr(l.id) && isStr(l.name) && l.name.length <= 40
export function sanitizeTasks(saved) {
  const { tasks } = pickList(saved, 'tasks', validTask)
  return { ...(tasks ? { tasks: tasks.map(cleanNotes) } : {}), ...pickList(saved, 'lists', validTaskList) }
}
export const sanitizeFinance = (saved) => pickList(saved, 'transactions', validTransaction)
export function sanitizeInvestments(saved) {
  const picked = pickList(saved, 'investments', validInvestment)
  return picked.investments ? { investments: picked.investments.map(cleanHistory) } : picked
}
export const sanitizeBills = (saved) => pickList(saved, 'items', validBill)
export function sanitizeAgenda(saved) {
  const out = pickList(saved, 'appointments', validAppointment)
  if (saved.googleIcs === '' || isGoogleIcsUrl(saved.googleIcs)) out.googleIcs = saved.googleIcs
  if (saved.feedToken === '' || (isStr(saved.feedToken) && /^[0-9a-f]{40,64}$/.test(saved.feedToken))) out.feedToken = saved.feedToken
  return out
}
export const sanitizeBenefits = (saved) => ({ ...pickList(saved, 'benefits', validBenefit), ...pickList(saved, 'entries', validEntry) })
export const sanitizePlan = (saved) => pickList(saved, 'buckets', validBucket)
export const sanitizeCards = (saved) => ({ ...pickList(saved, 'cards', validCard), ...pickList(saved, 'purchases', validPurchase), ...pickList(saved, 'payments', validPayment) })
export const sanitizeBudgets = (saved) => pickList(saved, 'limits', validLimit)
export const sanitizeGoals = (saved) => pickList(saved, 'goals', validGoal)
export const sanitizeTheme = (saved) => (['dark', 'light'].includes(saved.theme) ? { theme: saved.theme } : {})
/** Foto de perfil: vazia ou uma imagem JPEG/PNG/WebP em base64 de até ~300 KB (nunca outro tipo de endereço). */
export const MAX_PHOTO_LENGTH = 300_000
export const isValidPhoto = (v) =>
  v === '' || (isStr(v) && v.length <= MAX_PHOTO_LENGTH && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v))

export function sanitizeProfile(saved) {
  const out = {}
  if (isStr(saved.name)) out.name = saved.name.slice(0, 60)
  if (isValidPhoto(saved.photo)) out.photo = saved.photo
  return out
}

/** Mapa de { id: data em ms } (avisos dispensados/enviados). */
const timestamps = (map) => Object.fromEntries(Object.entries(map).filter(([key, at]) => isStr(key) && isNum(at)))

/** Preferências de alerta: cada regra é completada com os valores padrão. */
export function sanitizeAlerts(saved) {
  const out = {}
  for (const key of Object.keys(DEFAULT_ALERT_SETTINGS)) {
    const rule = saved[key]
    if (!isObj(rule)) continue
    const clean = {}
    if (typeof rule.enabled === 'boolean') clean.enabled = rule.enabled
    if (isStr(rule.time) && rule.time !== '' && isValidTime(rule.time)) clean.time = rule.time
    if (Array.isArray(rule.offsets)) clean.offsets = rule.offsets.filter((o) => isInt(o, 0, 365))
    if (Array.isArray(rule.minutes)) clean.minutes = rule.minutes.filter((o) => isInt(o, 1, 1440))
    if (typeof rule.overdue === 'boolean') clean.overdue = rule.overdue
    if (typeof rule.onlyHigh === 'boolean') clean.onlyHigh = rule.onlyHigh
    if (isInt(rule.threshold, 50, 100)) clean.threshold = rule.threshold
    out[key] = { ...DEFAULT_ALERT_SETTINGS[key], ...clean }
  }
  if (isObj(saved.dismissed)) out.dismissed = timestamps(saved.dismissed)
  if (isObj(saved.notified)) out.notified = timestamps(saved.notified)
  if (isObj(saved.snoozed)) out.snoozed = timestamps(saved.snoozed)
  if (typeof saved.browser === 'boolean') out.browser = saved.browser
  return out
}

/**
 * Opção `merge` do persist do Zustand: aplica o sanitizador antes de juntar
 * os dados salvos com o estado inicial. Dados corrompidos não quebram a tela.
 */
export const mergeWith = (sanitize) => (saved, current) => ({ ...current, ...(isObj(saved) ? sanitize(saved) : {}) })
