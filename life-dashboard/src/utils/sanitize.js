import { DEFAULT_ALERT_SETTINGS } from '../constants.js'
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
  optStr(t.priority)

const validTransaction = (t) =>
  isStr(t.id) &&
  ['income', 'expense'].includes(t.type) &&
  isNum(t.amount) &&
  t.amount > 0 &&
  isValidISODate(t.date) &&
  isStr(t.category) &&
  optStr(t.description) &&
  [undefined, null, 'once', 'monthly', 'installments'].includes(t.recurrence) &&
  (t.recurrence !== 'installments' || isInt(t.installments, 1, 120))

const validInvestment = (i) => isStr(i.id) && isStr(i.name) && isNum(i.invested) && isNum(i.current)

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
  isStr(a.id) && isStr(a.title) && isValidISODate(a.date) && (a.time == null || isValidTime(a.time)) && optStr(a.location) && optStr(a.notes)

const validBenefit = (b) =>
  isStr(b.id) &&
  isStr(b.name) &&
  isNum(b.monthlyAmount) &&
  b.monthlyAmount >= 0 &&
  (b.firstCredit == null || b.firstCredit === '' || isValidISODate(b.firstCredit)) &&
  (b.initialBalance == null || isNum(b.initialBalance))

const validEntry = (e) =>
  isStr(e.id) && isStr(e.benefitId) && ['spend', 'credit'].includes(e.type) && isNum(e.amount) && e.amount > 0 && isValidISODate(e.date)

const validBucket = (b) => isStr(b.id) && isStr(b.name) && isNum(b.percent) && b.percent >= 0 && b.percent <= 100 && Number.isInteger(b.color) && isStr(b.category)

// ---- Uma função por store (recebe os dados salvos, devolve só o que é válido) ----

export const sanitizeTasks = (saved) => pickList(saved, 'tasks', validTask)
export const sanitizeFinance = (saved) => pickList(saved, 'transactions', validTransaction)
export const sanitizeInvestments = (saved) => pickList(saved, 'investments', validInvestment)
export const sanitizeBills = (saved) => pickList(saved, 'items', validBill)
export const sanitizeAgenda = (saved) => pickList(saved, 'appointments', validAppointment)
export const sanitizeBenefits = (saved) => ({ ...pickList(saved, 'benefits', validBenefit), ...pickList(saved, 'entries', validEntry) })
export const sanitizePlan = (saved) => pickList(saved, 'buckets', validBucket)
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
    if (typeof rule.overdue === 'boolean') clean.overdue = rule.overdue
    if (typeof rule.onlyHigh === 'boolean') clean.onlyHigh = rule.onlyHigh
    out[key] = { ...DEFAULT_ALERT_SETTINGS[key], ...clean }
  }
  if (isObj(saved.dismissed)) out.dismissed = timestamps(saved.dismissed)
  if (isObj(saved.notified)) out.notified = timestamps(saved.notified)
  if (typeof saved.browser === 'boolean') out.browser = saved.browser
  return out
}

/**
 * Opção `merge` do persist do Zustand: aplica o sanitizador antes de juntar
 * os dados salvos com o estado inicial. Dados corrompidos não quebram a tela.
 */
export const mergeWith = (sanitize) => (saved, current) => ({ ...current, ...(isObj(saved) ? sanitize(saved) : {}) })
