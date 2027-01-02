import { merge } from './merge.js'

/*
  Motor da sincronização. Não conhece o Supabase nem a tela, para poder ser testado sozinho.

  - Cada área (`doc`) guarda no aparelho de qual versão da nuvem ela partiu (`seen`) e, se há mudança
    ainda não enviada, como ela estava antes da mudança (`base`). Isso sobrevive a fechar o app.
  - O envio só vale se a nuvem ainda estiver na versão `seen`. Se outro aparelho salvou antes,
    as duas versões são juntadas (lib/merge.js) e o envio é refeito.

  remote.list()                -> [{ key, data, updated_at }]
  remote.get(key)              -> { data, updated_at } | null
  remote.send(key, data, seen) -> updated_at novo, ou null se a nuvem já está em outra versão
  Qualquer um deles lança erro quando não consegue falar com o servidor.
*/
const PREFIX = 'life-dashboard:sync:'
const SAVE_DELAY = 800
const RETRY_DELAY = 15_000
const MAX_TRIES = 5

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

export function createSync({ docs, remote, storage, isOnline = () => true, onStatus = () => {}, onLinked = () => {}, chooseCloud = () => true, saveDelay = SAVE_DELAY, retryDelay = RETRY_DELAY }) {
  const memos = {} // { [key]: { seen, dirty, base } }
  const timers = {}
  const sending = new Map()
  let unsubscribers = []
  let running = false
  let linked = false // este aparelho já pertence a esta conta
  let failed = false
  let syncing = null
  let retryTimer
  let applying = false

  const pick = (doc, source = doc.store.getState()) => Object.fromEntries(doc.fields.map((field) => [field, source[field]]))
  const isDirty = (doc) => Boolean(memos[doc.key]?.dirty)
  const pending = () => docs.filter(isDirty)

  function readMemo(key) {
    try {
      const saved = JSON.parse(storage.getItem(PREFIX + key))
      if (isObj(saved)) return { seen: typeof saved.seen === 'string' ? saved.seen : null, dirty: saved.dirty === true, base: isObj(saved.base) ? saved.base : null }
    } catch {
      // Anotação estragada: começa de novo a partir da nuvem.
    }
    return { seen: null, dirty: false, base: null }
  }

  function setMemo(key, patch) {
    memos[key] = { ...memos[key], ...patch }
    try {
      storage.setItem(PREFIX + key, JSON.stringify(memos[key]))
    } catch {
      // Sem espaço para a cópia de antes: guarda pelo menos que falta enviar.
      try {
        storage.setItem(PREFIX + key, JSON.stringify({ ...memos[key], base: null }))
      } catch {
        // Sem armazenamento: continua valendo enquanto o app estiver aberto.
      }
    }
  }

  function report() {
    if (!running) return
    if (!isOnline()) onStatus('offline')
    else if (failed) onStatus('error')
    else if (sending.size > 0 || syncing || pending().length > 0) onStatus('saving')
    else onStatus('saved')
  }

  function setLocal(doc, values) {
    applying = true
    try {
      doc.store.setState(values)
    } finally {
      applying = false
    }
  }

  /** Recebe a versão da nuvem. Com mudança local ainda não enviada, junta as duas. */
  function receive(doc, row) {
    const theirs = { ...pick(doc), ...pick(doc, { ...pick(doc), ...(isObj(row.data) ? doc.sanitize(row.data) : {}) }) }
    if (isDirty(doc)) {
      const merged = merge(memos[doc.key].base ?? {}, pick(doc), theirs)
      setMemo(doc.key, { seen: row.updated_at, base: theirs })
      setLocal(doc, { ...merged, ...doc.sanitize(merged) })
    } else {
      setMemo(doc.key, { seen: row.updated_at })
      setLocal(doc, theirs)
    }
  }

  function scheduleRetry() {
    clearTimeout(retryTimer)
    if (running) retryTimer = setTimeout(sync, retryDelay)
  }

  function fail() {
    failed = true
    scheduleRetry()
  }

  async function sendOnce(doc) {
    const sent = pick(doc)
    const updatedAt = await remote.send(doc.key, sent, memos[doc.key].seen)
    if (!running) return true
    if (updatedAt) {
      // Mudou de novo durante o envio? O resto vai no próximo.
      const again = doc.fields.some((field) => doc.store.getState()[field] !== sent[field])
      setMemo(doc.key, { seen: updatedAt, dirty: again, base: again ? sent : null })
      return !again
    }
    const row = await remote.get(doc.key)
    if (!running) return true
    if (row) receive(doc, row)
    else setMemo(doc.key, { seen: null })
    return false
  }

  /** Envia uma área. Chamadas repetidas esperam o envio que já está em andamento. */
  function push(doc) {
    clearTimeout(timers[doc.key])
    if (!running || !linked || !isDirty(doc)) return undefined
    if (sending.has(doc.key)) return sending.get(doc.key)
    if (!isOnline()) {
      report()
      return undefined
    }
    const job = (async () => {
      try {
        for (let i = 0; i < MAX_TRIES; i++) {
          if (await sendOnce(doc)) {
            failed = false
            return
          }
        }
        fail()
      } catch {
        if (running) fail()
      }
    })().finally(() => {
      sending.delete(doc.key)
      report()
    })
    sending.set(doc.key, job)
    report()
    return job
  }

  function watch() {
    if (unsubscribers.length) return
    unsubscribers = docs.map((doc) =>
      doc.store.subscribe((state, previous) => {
        if (applying || !doc.fields.some((field) => state[field] !== previous[field])) return
        if (!isDirty(doc)) setMemo(doc.key, { dirty: true, base: pick(doc, previous) })
        clearTimeout(timers[doc.key])
        timers[doc.key] = setTimeout(() => push(doc), saveDelay)
        report()
      }),
    )
  }

  async function runSync() {
    const seenBefore = Object.fromEntries(docs.map((doc) => [doc.key, memos[doc.key].seen]))
    const rows = await remote.list()
    if (!running) return
    const keepCloud = linked || rows.length === 0 || chooseCloud()
    for (const doc of docs) {
      const row = rows.find((r) => r.key === doc.key)
      // Enviamos esta área enquanto a lista vinha: a lista já está velha para ela.
      if (sending.has(doc.key) || memos[doc.key].seen !== seenBefore[doc.key]) continue
      if (!row) setMemo(doc.key, { seen: null, dirty: true })
      else if (!keepCloud) setMemo(doc.key, { seen: row.updated_at, dirty: true, base: null }) // os dados deste aparelho substituem os da conta
      else if (row.updated_at !== memos[doc.key].seen) receive(doc, row)
    }
    if (!linked) onLinked()
    linked = true
    watch()
    failed = false
    await Promise.all(pending().map(push))
  }

  /** Busca o que mudou em outros aparelhos e envia o que falta. */
  function sync() {
    if (!running) return undefined
    clearTimeout(retryTimer)
    if (!isOnline()) {
      report()
      return undefined
    }
    syncing ??= runSync()
      .catch(() => {
        if (running) fail()
      })
      .finally(() => {
        syncing = null
        report()
      })
    report()
    return syncing
  }

  return {
    /** `alreadyLinked`: este aparelho já foi sincronizado com esta conta antes. */
    start(alreadyLinked) {
      running = true
      linked = alreadyLinked
      failed = false
      for (const doc of docs) memos[doc.key] = alreadyLinked ? readMemo(doc.key) : { seen: null, dirty: false, base: null }
      // Aparelho conhecido: o que for feito antes de a internet responder já fica anotado.
      if (linked) watch()
      return sync()
    },
    stop() {
      running = false
      unsubscribers.forEach((unsubscribe) => unsubscribe())
      unsubscribers = []
      Object.values(timers).forEach(clearTimeout)
      clearTimeout(retryTimer)
    },
    sync,
    isLinked: () => linked,
    /** Envia já, sem esperar (ao sair da tela ou da conta). */
    flush: () => Promise.all(pending().map(push)),
    hasPending: () => pending().length > 0,
    report,
    /** Outra janela do app (ex.: o site no Chrome) gravou algo no mesmo aparelho. */
    onStorage(storageKey) {
      if (!running || !linked) return
      const doc = docs.find((d) => storageKey === PREFIX + d.key || storageKey === d.store.persist?.getOptions().name)
      if (!doc) return
      if (storageKey.startsWith(PREFIX)) memos[doc.key] = readMemo(doc.key)
      else {
        applying = true
        try {
          doc.store.persist.rehydrate()
        } finally {
          applying = false
        }
      }
    },
  }
}
