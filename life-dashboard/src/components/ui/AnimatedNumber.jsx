import { useEffect, useRef, useState } from 'react'
import { useInView } from '../../hooks/useInView'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const DURATION = 700

/**
 * Número que "conta" até o valor quando aparece na tela e quando muda.
 * Leitores de tela recebem só o valor final (o texto animado fica escondido para eles).
 */
export default function AnimatedNumber({ value, format, className = '', style }) {
  const reduced = useReducedMotion()
  const [ref, inView] = useInView()
  const [shown, setShown] = useState(reduced ? value : 0)
  const current = useRef(reduced ? value : 0)

  useEffect(() => {
    if (!inView) return
    if (reduced) {
      current.current = value
      setShown(value)
      return
    }
    const from = current.current
    const start = performance.now()
    let frame
    const tick = (now) => {
      const progress = Math.min((now - start) / DURATION, 1)
      const eased = 1 - (1 - progress) ** 3
      current.current = from + (value - from) * eased
      setShown(current.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, inView, reduced])

  return (
    <span ref={ref} className={className} style={style}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  )
}
