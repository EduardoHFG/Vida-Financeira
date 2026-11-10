import { useMemo } from 'react'
import { useThemeStore } from '../store/useThemeStore'

/**
 * Lê os tokens de cor do CSS para usar nos gráficos.
 * (Atributos de SVG, como `fill`, não aceitam var(--x); por isso a cor é lida aqui
 * e recalculada sempre que o tema muda.)
 */
export function useThemeColors() {
  const theme = useThemeStore((s) => s.theme)

  return useMemo(() => {
    const css = getComputedStyle(document.documentElement)
    const rgb = (name, alpha = 1) => `rgb(${css.getPropertyValue(name).trim()} / ${alpha})`
    return {
      theme,
      income: rgb('--data-in'),
      expense: rgb('--data-out'),
      invest: rgb('--data-inv'),
      ink: rgb('--ink'),
      axis: rgb('--ink', 0.75),
      grid: rgb('--ink', 0.15),
      zero: rgb('--ink', 0.5),
      panel: css.getPropertyValue('--panel-solid').trim(),
    }
  }, [theme])
}
