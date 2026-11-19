import { useEffect } from 'react'
import { useAppearanceStore } from '../store/useAppearanceStore'
import { hexToTriplet, isHexColor, onColor } from '../utils/appearance'

/**
 * Aplica a aparência escolhida no site todo, por cima dos dois temas (claro e escuro):
 * foto de fundo fosca e as cores de destaque, receitas, despesas e investimentos.
 */
export function useApplyAppearance() {
  const photo = useAppearanceStore((s) => s.photo)
  const blur = useAppearanceStore((s) => s.blur)
  const dim = useAppearanceStore((s) => s.dim)
  const colors = useAppearanceStore((s) => s.colors)

  useEffect(() => {
    const style = document.documentElement.style
    const set = (name, value) => (value ? style.setProperty(name, value) : style.removeProperty(name))

    set('--photo', photo ? `url("${photo}")` : '')
    set('--bg-blur', photo ? `${blur}px` : '')
    set('--bg-dim', photo ? String(dim / 100) : '')

    const hex = (key) => (isHexColor(colors[key]) ? colors[key] : null)
    set('--accent', hex('accent') && hexToTriplet(hex('accent')))
    set('--on-accent', hex('accent') && onColor(hex('accent')))
    // Cada cor de dado também pinta os textos de ganho, perda e informação.
    for (const [key, vars] of [
      ['income', ['--data-in', '--gain']],
      ['expense', ['--data-out', '--loss']],
      ['invest', ['--data-inv', '--info']],
    ]) {
      for (const name of vars) set(name, hex(key) && hexToTriplet(hex(key)))
    }
  }, [photo, blur, dim, colors])
}
