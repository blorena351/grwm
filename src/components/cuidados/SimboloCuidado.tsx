import { svgCuidado } from './desenhos'
import type { FamiliaCuidado, ValorCuidado } from '../../types'

interface Props {
  /** Família da norma: `lavagem`, `branqueamento`, `secagem`, `ferro` ou
      `limpezaSeco`. */
  familia: FamiliaCuidado
  /** Valor dentro da família (ex. `'30'`, `'mao'`, `'nao'`). O mesmo `'nao'`
      desenha coisas diferentes conforme a família. */
  valor: ValorCuidado
  /** O tamanho vem daqui (`text-[24px]`), como em qualquer ícone da app. */
  className?: string
}

/**
 * Símbolo de conservação têxtil (ISO 3758), desenhado em SVG — ver
 * `desenhos.ts`.
 *
 * O markup vem de `svgCuidado` em vez de JSX de propósito: é a mesma string
 * que a página de revisão (`design-preview/cuidados.html`) mostra, portanto o
 * que se aprova é literalmente o que a app desenha. As strings são constantes
 * do código, não input de ninguém.
 *
 * O símbolo traz `role="img"` e `aria-label` em PT-PT, mas — como diz o
 * DESIGN.md — nunca deve aparecer sozinho: leva sempre o rótulo em texto ao
 * lado ou por baixo.
 */
export function SimboloCuidado({ familia, valor, className = '' }: Props) {
  return (
    <span
      className={`inline-flex ${className}`}
      dangerouslySetInnerHTML={{ __html: svgCuidado(familia, valor) }}
    />
  )
}
