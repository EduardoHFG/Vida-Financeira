// Rolagem entre as seções da página.

/** Os avisos usam nomes antigos de área; aqui viram a seção correspondente. */
const SECTION_FOR = {
  tasks: 'checkin',
  agenda: 'agenda',
  payables: 'contas',
  receivables: 'contas',
}

/** Rola até a seção (suave, a menos que a pessoa prefira menos movimento) e move o foco para ela. */
export function scrollToSection(id) {
  const target = document.getElementById(SECTION_FOR[id] ?? id)
  if (!target) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  target.focus({ preventScroll: true })
}
