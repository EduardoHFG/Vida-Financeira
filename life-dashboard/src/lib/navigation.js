// Abas com endereço próprio (/agenda, /financas…), sem biblioteca de rotas.
// O botão Voltar do navegador funciona e dá para salvar o link de uma aba.
import { useSyncExternalStore } from 'react'
import { NAV_ITEMS } from '../constants'
import { playTabSound } from './sounds'

const PAGE_IDS = NAV_ITEMS.map((item) => item.id)
const CHANGE = 'routechange'

/** Para onde a página deve ir depois de trocar de aba: título da aba ou uma parte dela. */
let pendingTarget = null

export const pathFor = (id) => (id === 'hoje' ? '/' : `/${id}`)

/** Aba atual, lida do endereço. Endereço desconhecido abre "Hoje". */
function currentPage() {
  const id = location.pathname.replace(/^\/+|\/+$/g, '')
  return PAGE_IDS.includes(id) ? id : 'hoje'
}

function subscribe(callback) {
  window.addEventListener('popstate', callback)
  window.addEventListener(CHANGE, callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(CHANGE, callback)
  }
}

/** Aba atual (atualiza ao clicar nas abas e no Voltar do navegador). */
export const useRoute = () => useSyncExternalStore(subscribe, currentPage)

/** Rola até uma parte da página (suave, a menos que a pessoa prefira menos movimento) e move o foco para ela. */
export function scrollToSection(id) {
  const target = document.getElementById(id)
  if (!target) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  target.focus({ preventScroll: true })
}

/**
 * Abre uma aba. `anchor` é uma parte da aba para onde rolar (ex.: 'checkin').
 * Na mesma aba, só rola; em outra, troca o endereço e o App cuida do foco.
 */
export function navigate(id, anchor) {
  if (id === currentPage()) {
    if (anchor) scrollToSection(anchor)
    else window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  pendingTarget = anchor ?? 'page-title'
  playTabSound()
  history.pushState(null, '', pathFor(id))
  window.dispatchEvent(new Event(CHANGE))
}

/** Usado pelo App depois de mostrar a nova aba. */
export function takePendingTarget() {
  const target = pendingTarget
  pendingTarget = null
  return target
}

/**
 * Propriedades de um link para uma aba: endereço de verdade (abre em nova guia com Ctrl/⌘)
 * e troca de aba sem recarregar no clique comum.
 */
export function linkTo(id, onNavigate) {
  return {
    href: pathFor(id),
    onClick: (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      navigate(id)
      onNavigate?.()
    },
  }
}

/** Os avisos usam nomes de área; aqui viram a aba (e a parte da aba) correspondente. */
const AREA = {
  tasks: ['hoje', 'checkin'],
  agenda: ['agenda'],
  payables: ['contas', 'payable-title'],
  receivables: ['contas', 'receivable-title'],
  cards: ['cartoes'],
  budgets: ['planejamento', 'budgets-title'],
}

/** Abre a aba de um aviso. */
export function openArea(area) {
  const [id, anchor] = AREA[area] ?? [area]
  navigate(PAGE_IDS.includes(id) ? id : 'hoje', anchor)
}
