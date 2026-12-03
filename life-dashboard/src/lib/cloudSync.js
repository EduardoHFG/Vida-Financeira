import { useAgendaStore } from '../store/useAgendaStore'
import { useAlertStore } from '../store/useAlertStore'
import { useAppearanceStore } from '../store/useAppearanceStore'
import { useAuthStore } from '../store/useAuthStore'
import { useBenefitStore } from '../store/useBenefitStore'
import { useBudgetStore } from '../store/useBudgetStore'
import { useCardStore } from '../store/useCardStore'
import { useFinanceStore } from '../store/useFinanceStore'
import { useGoalStore } from '../store/useGoalStore'
import { useInvestmentStore } from '../store/useInvestmentStore'
import { usePayableStore } from '../store/usePayableStore'
import { usePlanStore } from '../store/usePlanStore'
import { useReceivableStore } from '../store/useReceivableStore'
import { useProfileStore } from '../store/useProfileStore'
import { useTaskStore } from '../store/useTaskStore'
import { sanitizeAppearance } from '../utils/appearance'
import { sanitizeAgenda, sanitizeAlerts, sanitizeBenefits, sanitizeBills, sanitizeBudgets, sanitizeCards, sanitizeFinance, sanitizeGoals, sanitizeInvestments, sanitizePlan, sanitizeProfile, sanitizeTasks } from '../utils/sanitize'
import { subscribePush, unsubscribePush } from './push'
import { supabase } from './supabase'

/**
 * Sincronização com a nuvem.
 * Cada store vira uma linha em `user_state` (um JSON por usuário e chave).
 * Vale a alteração mais recente de cada store.
 * A mesma lista é usada para baixar e restaurar os dados (lib/backup.js).
 */
export const DOCS = [
  { key: 'tasks', store: useTaskStore, fields: ['tasks', 'lists'], sanitize: sanitizeTasks },
  { key: 'finance', store: useFinanceStore, fields: ['transactions'], sanitize: sanitizeFinance },
  { key: 'investments', store: useInvestmentStore, fields: ['investments'], sanitize: sanitizeInvestments },
  { key: 'receivables', store: useReceivableStore, fields: ['items'], sanitize: sanitizeBills },
  { key: 'payables', store: usePayableStore, fields: ['items'], sanitize: sanitizeBills },
  { key: 'agenda', store: useAgendaStore, fields: ['appointments', 'googleIcs', 'feedToken'], sanitize: sanitizeAgenda },
  { key: 'benefits', store: useBenefitStore, fields: ['benefits', 'entries'], sanitize: sanitizeBenefits },
  { key: 'cards', store: useCardStore, fields: ['cards', 'purchases', 'payments'], sanitize: sanitizeCards },
  { key: 'goals', store: useGoalStore, fields: ['goals'], sanitize: sanitizeGoals },
  { key: 'budgets', store: useBudgetStore, fields: ['limits'], settings: true, sanitize: sanitizeBudgets },
  { key: 'plan', store: usePlanStore, fields: ['buckets'], settings: true, sanitize: sanitizePlan },
  { key: 'profile', store: useProfileStore, fields: ['name', 'photo'], settings: true, sanitize: sanitizeProfile },
  // A foto de fundo fica só no aparelho (é grande e cada aparelho tem uma tela diferente).
  { key: 'appearance', store: useAppearanceStore, fields: ['blur', 'dim', 'colors', 'charts'], settings: true, sanitize: sanitizeAppearance },
  { key: 'alerts', store: useAlertStore, fields: ['checkin', 'agenda', 'payables', 'receivables', 'cards', 'budgets', 'dismissed', 'snoozed'], settings: true, sanitize: sanitizeAlerts },
]

const SYNCED_USER_KEY = 'life-dashboard:synced-user'
const THEME_KEY = 'life-dashboard:theme'
const SAVE_DELAY = 800

let userId = null
let started = false
let syncing = false
let applying = false
let unsubscribers = []
const timers = {}
const dirty = new Set()
const lastSeen = {}

const setStatus = (syncStatus) => useAuthStore.setState({ syncStatus })
const pick = (doc) => Object.fromEntries(doc.fields.map((field) => [field, doc.store.getState()[field]]))

async function save(doc) {
  clearTimeout(timers[doc.key])
  if (!userId) return
  const updated_at = new Date().toISOString()
  setStatus('saving')
  const { error } = await supabase.from('user_state').upsert({ user_id: userId, key: doc.key, data: pick(doc), updated_at })
  if (error) {
    setStatus('error')
    return
  }
  dirty.delete(doc.key)
  lastSeen[doc.key] = updated_at
  if (dirty.size === 0) setStatus('saved')
}

function schedule(doc) {
  dirty.add(doc.key)
  clearTimeout(timers[doc.key])
  timers[doc.key] = setTimeout(() => save(doc), SAVE_DELAY)
}

function apply(doc, row) {
  applying = true
  // Dados da nuvem passam pela mesma validação do LocalStorage.
  doc.store.setState(row.data && typeof row.data === 'object' ? doc.sanitize(row.data) : {})
  applying = false
  lastSeen[doc.key] = row.updated_at
}

/** Primeiro acesso neste aparelho com dados dos dois lados: a pessoa decide. */
function shouldKeepCloud(rows) {
  if (localStorage.getItem(SYNCED_USER_KEY) === userId || rows.length === 0) return true
  const hasLocalData = DOCS.some((doc) => !doc.settings && doc.fields.some((field) => doc.store.getState()[field].length > 0))
  if (!hasLocalData) return true
  return confirm(
    'Sua conta já tem dados salvos e este aparelho também.\n\nOK = usar os dados da conta (os deste aparelho serão substituídos)\nCancelar = enviar os dados deste aparelho (os da conta serão substituídos)',
  )
}

async function firstSync() {
  syncing = true
  try {
    await runFirstSync()
  } finally {
    syncing = false
  }
}

async function runFirstSync() {
  const { data: rows, error } = await supabase.from('user_state').select('key,data,updated_at').eq('user_id', userId)
  if (error) {
    setStatus('error') // tenta de novo quando a pessoa voltar para a aba
    return
  }

  const keepCloud = shouldKeepCloud(rows)
  for (const doc of DOCS) {
    const row = rows.find((r) => r.key === doc.key)
    if (row && keepCloud) apply(doc, row)
    else await save(doc)
  }

  localStorage.setItem(SYNCED_USER_KEY, userId)
  unsubscribers = DOCS.map((doc) =>
    doc.store.subscribe((state, previous) => {
      if (applying) return
      if (doc.fields.some((field) => state[field] !== previous[field])) schedule(doc)
    }),
  )
  started = true
  setStatus('saved')

  if (useAlertStore.getState().browser && Notification.permission === 'granted') {
    subscribePush(userId).catch(() => {})
  }
}

/** Traz o que mudou em outros aparelhos e reenvia o que tinha falhado. */
async function refresh() {
  if (!userId || document.visibilityState === 'hidden') return
  if (!started) return syncing ? undefined : firstSync()

  const { data: rows, error } = await supabase.from('user_state').select('key,data,updated_at').eq('user_id', userId)
  if (error) return
  for (const doc of DOCS) {
    if (dirty.has(doc.key)) {
      save(doc)
      continue
    }
    const row = rows.find((r) => r.key === doc.key)
    if (row && (!lastSeen[doc.key] || row.updated_at > lastSeen[doc.key])) apply(doc, row)
  }
}

function startSync(user) {
  userId = user.id
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('online', refresh)
  firstSync()
}

function stopSync() {
  document.removeEventListener('visibilitychange', refresh)
  window.removeEventListener('online', refresh)
  unsubscribers.forEach((unsubscribe) => unsubscribe())
  unsubscribers = []
  Object.values(timers).forEach(clearTimeout)
  dirty.clear()
  started = false
  userId = null
  setStatus('idle')
}

/** Acompanha a sessão. Sem Supabase configurado, apenas libera a tela. */
export function initAuth() {
  if (!supabase) {
    useAuthStore.setState({ ready: true })
    return
  }
  supabase.auth.onAuthStateChange((event, session) => {
    // O Supabase pede para não chamar outras funções dele dentro deste callback.
    setTimeout(() => {
      const user = session?.user ?? null
      // Depois de voltar do Google ou do link do e-mail, sobra um "#" no endereço.
      if (user && location.href.endsWith('#')) history.replaceState(null, '', location.pathname + location.search)
      useAuthStore.setState((state) => ({ user, ready: true, recovery: state.recovery || event === 'PASSWORD_RECOVERY' }))
      if (user && user.id !== userId) {
        // Nome informado no cadastro (útil quando a conta é confirmada em outro aparelho).
        const metaName = user.user_metadata?.name
        if (typeof metaName === 'string' && !useProfileStore.getState().name) useProfileStore.getState().setName(metaName.trim())
        startSync(user)
      }
      if (!user && userId) stopSync()
    }, 0)
  })
}

/** Apaga os dados do app deste navegador (o tema fica) e volta para o início do site. */
export function clearDeviceData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('life-dashboard:') && key !== THEME_KEY)
    .forEach((key) => localStorage.removeItem(key))
  location.replace('/')
}

/** Salva o que falta, sai da conta e limpa os dados deste navegador. */
export async function signOutAndClear() {
  await Promise.all(DOCS.filter((doc) => dirty.has(doc.key)).map(save))
  await unsubscribePush().catch(() => {})
  await supabase.auth.signOut()
  clearDeviceData() // volta para a tela de entrar
}

/**
 * Exclui a conta de vez (pelo servidor, que é quem pode apagar usuários)
 * e depois limpa este navegador. Os dados na nuvem são apagados junto com a conta.
 */
export async function deleteAccountAndClear() {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sua sessão expirou. Entre de novo e tente outra vez.')
  const response = await fetch('/api/delete-account', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
  if (!response?.ok) {
    throw new Error(response?.status === 503 ? 'A exclusão de contas ainda não foi ativada no servidor.' : 'Não foi possível excluir a conta agora. Verifique a internet e tente de novo.')
  }
  stopSync() // nada mais é enviado para a conta apagada
  await unsubscribePush().catch(() => {})
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  clearDeviceData()
}
