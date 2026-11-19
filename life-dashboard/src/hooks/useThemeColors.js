import { useMemo } from 'react'
import { useAppearanceStore } from '../store/useAppearanceStore'
import { useThemeStore } from '../store/useThemeStore'
import { chartColors } from '../utils/appearance'

/**
 * Lê os tokens de cor do CSS para usar nos gráficos.
 * (Atributos de SVG, como `fill`, não aceitam var(--x); por isso a cor é lida aqui
 * e recalculada sempre que o tema ou a aparência mudam.)
 * Com `chartId`, aplica também as cores escolhidas para aquele gráfico.
 */
export function useThemeColors(chartId) {
  const theme = useThemeStore((s) => s.theme)
  const colors = useAppearanceStore((s) => s.colors)
  const charts = useAppearanceStore((s) => s.charts)

  return useMemo(() => {
    const css = getComputedStyle(document.documentElement)
    const rgb = (name, alpha = 1) => `rgb(${css.getPropertyValue(name).trim()} / ${alpha})`
    // As cores padrão do tema (*-base); as escolhidas em Aparência entram por cima.
    const base = {
      income: rgb('--data-in-base'),
      expense: rgb('--data-out-base'),
      invest: rgb('--data-inv-base'),
      ink: rgb('--ink'),
      axis: rgb('--ink', 0.75),
      grid: rgb('--ink', 0.15),
      zero: rgb('--ink', 0.5),
      panel: css.getPropertyValue('--panel-solid').trim(),
    }
    return chartColors(base, colors, charts, chartId)
  }, [theme, colors, charts, chartId])
}
