/** Marca do site: o símbolo e, se `withName`, o nome ao lado. */
export default function Brand({ withName = true, className = '', nameClassName = '' }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <img src="/icon-192.png" alt="" width="36" height="36" className="h-9 w-9 shrink-0" />
      {withName && <span className={`whitespace-nowrap text-base font-semibold ${nameClassName}`}>Vida Financeira</span>}
    </span>
  )
}
