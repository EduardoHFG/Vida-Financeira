// Pedido de instalação do navegador (Chrome e Edge). Ele chega uma vez, logo depois de abrir o site,
// então é guardado aqui para o convite e para a aba do app usarem o mesmo.
import { useSyncExternalStore } from 'react'

let request = null
let done = false // instalado agora, nesta visita
const listeners = new Set()
const set = (next) => {
  request = next
  listeners.forEach((listener) => listener())
}

/** Chamado no início do site, antes de o React montar. */
export function watchInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    set(event)
  })
  window.addEventListener('appinstalled', () => {
    done = true
    set(null)
  })
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** O navegador já ofereceu instalar? */
export const useCanInstall = () => useSyncExternalStore(subscribe, () => request !== null)
/** Acabou de ser instalado nesta visita? */
export const useJustInstalled = () => useSyncExternalStore(subscribe, () => done)

/** Abre o pedido do navegador. Cada pedido só serve uma vez. Devolve true se a pessoa aceitou. */
export async function askInstall() {
  const event = request
  if (!event) return false
  set(null)
  await event.prompt()
  return (await event.userChoice).outcome === 'accepted'
}

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isAndroid = () => /android/i.test(navigator.userAgent)
export const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true
