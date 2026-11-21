import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from '../lib/supabase'
import { useAgendaStore } from '../store/useAgendaStore'

/*
  Eventos do Google Agenda (só leitura), buscados pelo servidor do site.
  Ficam guardados na memória e são atualizados a cada 10 minutos enquanto o site está aberto.
*/

const REFRESH_MS = 10 * 60_000
let state = { url: '', events: [], status: 'idle', error: '', at: 0 }
const listeners = new Set()
let inFlight = null

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

/** Busca agora os eventos do Google (também usado pelo botão "Atualizar"). */
export async function refreshGoogleEvents(url) {
  if (!url || !supabase) return
  if (inFlight?.url === url) return inFlight.promise
  if (state.url !== url) setState({ url, events: [], error: '', at: 0 })
  setState({ status: 'loading' })
  const promise = (async () => {
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error('Entre na sua conta para ver o Google Agenda aqui.')
      const response = await fetch('/api/google-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ url, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || 'Não foi possível buscar o Google Agenda.')
      if (state.url === url) setState({ events: body.events ?? [], status: 'ok', error: '', at: Date.now() })
    } catch (error) {
      if (state.url === url) setState({ status: 'error', error: error.message, at: Date.now() })
    } finally {
      inFlight = null
    }
  })()
  inFlight = { url, promise }
  return promise
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** { events, status: 'idle'|'loading'|'ok'|'error', error, at } do Google Agenda ligado. */
export function useGoogleEvents() {
  const url = useAgendaStore((s) => s.googleIcs)
  const snapshot = useSyncExternalStore(subscribe, () => state)

  useEffect(() => {
    if (!url) {
      if (state.url) setState({ url: '', events: [], status: 'idle', error: '', at: 0 })
      return undefined
    }
    if (state.url !== url || Date.now() - state.at > REFRESH_MS) refreshGoogleEvents(url)
    const timer = setInterval(() => document.visibilityState === 'visible' && refreshGoogleEvents(url), REFRESH_MS)
    return () => clearInterval(timer)
  }, [url])

  return url ? snapshot : { events: [], status: 'idle', error: '', at: 0 }
}
