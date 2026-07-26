import type { ReactNode } from 'react'
import { Simbolo } from './Simbolo'

interface Props {
  /** Mensagem principal — o que falta aqui. */
  mensagem: string
  /** Linha de apoio opcional. */
  detalhe?: string
  /** Botão ou link de acção. */
  acao?: ReactNode
  /** Micro-label acima da mensagem. */
  icone?: ReactNode
  /** Nome de um Material Symbol a mostrar no topo. */
  simbolo?: string
}

export function EmptyState({
  mensagem,
  detalhe,
  acao,
  icone,
  simbolo,
}: Props) {
  return (
    <div className="border border-dashed border-line-2 bg-s-low">
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        {simbolo && <Simbolo nome={simbolo} className="text-[32px] text-ink-2" />}
        {icone && <p className="micro">{icone}</p>}
        <p className="text-[18px] leading-6 font-semibold tracking-[-0.01em] text-ink">
          {mensagem}
        </p>
        {detalhe && (
          <p className="max-w-xs text-[13px] leading-relaxed text-ink-2">
            {detalhe}
          </p>
        )}
        {acao && <div className="mt-2">{acao}</div>}
      </div>
    </div>
  )
}
