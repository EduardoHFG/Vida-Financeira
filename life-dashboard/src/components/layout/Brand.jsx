/** Marca do site: o símbolo e, se `withName`, o nome ao lado. */
export default function Brand({ withName = true, className = '', nameClassName = '' }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink text-[13px] font-bold tracking-tight text-canvas" aria-hidden="true">
        R$
      </span>
      {withName && <span className={`whitespace-nowrap text-base font-semibold ${nameClassName}`}>Vida Financeira</span>}
    </span>
  )
}
