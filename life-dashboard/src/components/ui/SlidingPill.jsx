import { useLayoutEffect, useRef } from 'react'

/** Posição de um elemento dentro do contêiner (ignora escalas e animações em andamento). */
function offsetWithin(element, container) {
  let x = 0
  let y = 0
  for (let node = element; node && node !== container; node = node.offsetParent) {
    x += node.offsetLeft
    y += node.offsetTop
  }
  return { x, y }
}

/**
 * Fundo da opção escolhida, que desliza de uma opção para a outra.
 * Coloque dentro de um contêiner com posição relativa (.segmented já tem);
 * ele procura sozinho a opção marcada.
 *
 * Props:
 * - target:    seletor da opção marcada
 * - as:        tag usada (ex.: 'li' dentro de uma lista)
 * - className: cor do fundo
 */
export default function SlidingPill({ target = '[aria-pressed="true"]', as: Tag = 'span', className = 'bg-ink/10' }) {
  const ref = useRef(null)
  const place = useRef(() => {})

  place.current = () => {
    const pill = ref.current
    const option = pill?.parentElement.querySelector(target)
    if (!pill) return
    if (!option || option.offsetWidth === 0) {
      pill.style.opacity = '0'
      return
    }
    const { x, y } = offsetWithin(option, pill.parentElement)
    pill.style.width = `${option.offsetWidth}px`
    pill.style.height = `${option.offsetHeight}px`
    pill.style.transform = `translate(${x}px, ${y}px)`
    pill.style.opacity = '1'
  }

  // A cada renderização: a opção marcada pode ter mudado.
  useLayoutEffect(() => place.current())

  // O tamanho muda ao girar o celular ou quando a fonte termina de carregar.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => place.current())
    observer.observe(ref.current.parentElement)
    // Só depois da primeira posição o movimento é ligado (senão ele "voa" do canto ao abrir).
    const frame = requestAnimationFrame(() => ref.current?.classList.add('is-ready'))
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return <Tag ref={ref} aria-hidden="true" role={Tag === 'li' ? 'presentation' : undefined} className={`sliding-pill ${className}`} />
}
