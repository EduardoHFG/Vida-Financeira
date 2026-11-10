// Animação padrão dos itens de lista (entrar, sair e reorganizar sem "pulo").
// `layout="position"` anima a troca de lugar usando só transform.
export const itemMotion = {
  layout: 'position',
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -24, transition: { duration: 0.18 } },
  transition: { duration: 0.24, ease: [0.2, 0.7, 0.2, 1] },
}
