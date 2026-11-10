import Reveal from '../ui/Reveal'

/**
 * Uma seção da página: título grande, descrição curta e o conteúdo.
 * `tabIndex={-1}` deixa a navegação mover o foco para cá (acessibilidade).
 */
export default function Section({ id, title, description, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} tabIndex={-1} className="scroll-mt-6 space-y-6 outline-none">
      <Reveal as="header">
        <h2 id={`${id}-title`} className="section-title">
          {title}
        </h2>
        {description && <p className="mt-3 max-w-2xl text-base text-muted">{description}</p>}
      </Reveal>
      <Reveal delay={80} className="space-y-6">
        {children}
      </Reveal>
    </section>
  )
}
