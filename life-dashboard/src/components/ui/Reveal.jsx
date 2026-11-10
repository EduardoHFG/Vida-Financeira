import { useInView } from '../../hooks/useInView'

/**
 * Revela o conteúdo com um leve fade + subida quando ele entra na tela (uma vez só).
 * As regras ficam no CSS ([data-reveal]); com movimento reduzido, aparece na hora.
 */
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView()
  return (
    <Tag ref={ref} data-reveal={inView ? 'shown' : ''} style={{ transitionDelay: `${delay}ms` }} className={className} {...rest}>
      {children}
    </Tag>
  )
}
