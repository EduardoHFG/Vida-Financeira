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
import { createSync } from './syncEngine'

/**
 * Sincronização com a nuvem.
 * Cada store vira uma linha em `user_state` (um JSON por usuário e chave).
 * Mudanças feitas sem internet ficam guardadas e são juntadas com as da nuvem (lib/syncEngine.js).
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

let userId = null

// Rede ruim não pode deixar o envio preso: passou disso, conta como falha e tenta de novo.
const TIMEOUT = 20_000
const limit = () => AbortSignal.timeout(TIMEOUT)

/**
 * Sem sessão válida o banco responde "nenhuma linha" em vez de erro, e isso pareceria uma conta vazia.
 * Por isso toda conversa com a nuvem confere antes quem está conectado.
 */
async function table() {
  const owner = userId
  const { data } = await supabase.auth.getSession()
  if (!owner || data.session?.user.id !== owner) throw new Error('Sem sessão')
  return { owner, rows: supabase.from('user_state') }
}

const unwrap = ({ data, error }) => {
  if (error) throw error
  return data
}

const remote = {
  async list() {
    const { owner, rows } = await table()
    return unwrap(await rows.select('key,data,updated_at').eq('user_id', owner).abortSignal(limit()))
  },
  async get(key) {
    const { owner, rows } = await table()
    return unwrap(await rows.select('data,updated_at').eq('user_id', owner).eq('key', key).abortSignal(limit()).maybeSingle())
  },
  async send(key, data, seen) {
    const { owner, rows } = await table()
    const values = { data, updated_at: new Date().toISOString() }
    const query = seen
      ? rows.update(values).eq('user_id', owner).eq('key', key).eq('updated_at', seen)
      : rows.upsert({ user_id: owner, key, ...values }, { onConflict: 'user_id,key', ignoreDuplicates: true })
    return unwrap(await query.select('updated_at').abortSignal(limit()))[0]?.updated_at ?? null
  },
}

/** Primeiro acesso neste aparelho com dados dos dois lados: a pessoa decide. */
function chooseCloud() {
  const hasLocalData = DOCS.some((doc) => !doc.settings && doc.fields.some((field) => doc.store.getState()[field].length > 0))
  if (!hasLocalData) return true
  return confirm(
    'Sua conta já tem dados salvos e este aparelho também.\n\nOK = usar os dados da conta (os deste aparelho serão substituídos)\nCancelar = enviar os dados deste aparelho (os da conta serão substituídos)',
  )
}

const engine = createSync({
  docs: DOCS,
  remote,
  storage: localStorage,
  isOnline: () => navigator.onLine,
  onStatus: (syncStatus) => useAuthStore.setState({ syncStatus }),
  chooseCloud,
  onLinked: () => localStorage.setItem(SYNCED_USER_KEY, userId),
})

/** Ao voltar para o app, busca as novidades; ao sair, envia o que falta sem esperar. */
const onVisibility = () => (document.visibilityState === 'hidden' ? engine.flush() : engine.sync())
const onStorage = (event) => event.key && event.newValue !== null && engine.onStorage(event.key)

async function startSync(user) {
  userId = user.id
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('online', engine.sync)
  window.addEventListener('offline', engine.report)
  window.addEventListener('storage', onStorage)
  await engine.start(localStorage.getItem(SYNCED_USER_KEY) === userId)

  if (userId === user.id && useAlertStore.getState().browser && window.Notification?.permission === 'granted') {
    subscribePush(userId).catch(() => {})
  }
}

function stopSync() {
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('online', engine.sync)
  window.removeEventListener('offline', engine.report)
  window.removeEventListener('storage', onStorage)
  engine.stop()
  userId = null
  useAuthStore.setState({ syncStatus: 'idle' })
}

/**
 * Pessoa da sessão guardada neste aparelho. Sem internet o Supabase não consegue renovar
 * o acesso (vale 1 hora) e avisa "sem sessão", mas a sessão continua guardada: o app abre
 * com os dados do aparelho e o acesso é renovado quando a conexão voltar.
 */
function storedUser() {
  try {
    const user = JSON.parse(localStorage.getItem(supabase.auth.storageKey))?.user
    return typeof user?.id === 'string' ? user : null
  } catch {
    return null
  }
}

/** Acompanha a sessão. Sem Supabase configurado, apenas libera a tela. */
export function initAuth() {
  if (!supabase) {
    useAuthStore.setState({ ready: true })
    return
  }
  // Aparelho já usado por esta conta: abre na hora com os dados daqui, sem esperar a internet.
  const known = storedUser()
  if (known && localStorage.getItem(SYNCED_USER_KEY) === known.id) {
    useAuthStore.setState({ user: known, ready: true })
    startSync(known)
  }
  supabase.auth.onAuthStateChange((event, session) => {
    // O Supabase pede para não chamar outras funções dele dentro deste callback.
    setTimeout(() => {
      const user = session?.user ?? storedUser()
      // Depois de voltar do Google ou do link do e-mail, sobra um "#" no endereço.
      if (user && location.href.endsWith('#')) history.replaceState(null, '', location.pathname + location.search)
      useAuthStore.setState((state) => ({ user, ready: true, recovery: state.recovery || event === 'PASSWORD_RECOVERY' }))
      if (user && user.id !== userId) {
        // Nome informado no cadastro (útil quando a conta é confirmada em outro aparelho).
        const metaName = user.user_metadata?.name
        if (typeof metaName === 'string' && !useProfileStore.getState().name) useProfileStore.getState().setName(metaName.trim())
        startSync(user)
      } else if (user && session && useAuthStore.getState().syncStatus !== 'saved') {
        engine.sync() // acesso renovado depois de ficar sem internet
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

/** Salva o que falta, sai da conta e limpa os dados deste navegador. Nunca apaga o que ainda não foi enviado. */
export async function signOutAndClear() {
  if (!navigator.onLine) throw new Error('Você está sem internet. Conecte para sair da conta sem perder nada.')
  await engine.flush()
  if (engine.hasPending()) throw new Error('Ainda há mudanças que não foram enviadas. Verifique a internet e tente de novo.')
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
