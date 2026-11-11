/**
 * Uma aba: título grande, descrição curta e o conteúdo.
 * O título recebe o foco ao trocar de aba (leitores de tela anunciam onde a pessoa está).
 */
export default function Page({ title, description, children }) {
  return (
    <section aria-labelledby="page-title" className="space-y-5 sm:space-y-6">
      <header className="enter">
        <h1 id="page-title" tabIndex={-1} className="section-title outline-none">
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-base text-muted sm:mt-3">{description}</p>}
      </header>
      <div className="enter space-y-5 sm:space-y-6" style={{ '--i': 1 }}>
        {children}
      </div>
    </section>
  )
}
