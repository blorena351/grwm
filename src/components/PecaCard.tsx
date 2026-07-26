import { usePhotoUrl } from '../services/photos'
import { CATEGORIA_LABELS, type Peca } from '../types'
import { Simbolo } from './Simbolo'

interface Props {
  peca: Peca
  onClick?: (peca: Peca) => void
  /** Realce visual (ex. peça selecionada para um outfit). */
  selecionada?: boolean
}

export function PecaCard({ peca, onClick, selecionada = false }: Props) {
  const url = usePhotoUrl(peca.foto)
  const interativo = Boolean(onClick)
  // Sem nome, a categoria é o melhor identificador que temos.
  const titulo = peca.nome?.trim() || CATEGORIA_LABELS[peca.categoria]

  return (
    <button
      type="button"
      disabled={!interativo}
      onClick={onClick ? () => onClick(peca) : undefined}
      className={`group flex h-full w-full flex-col bg-bg p-2 text-left transition-colors disabled:cursor-default ${
        selecionada
          ? 'border-2 border-line p-[7px]'
          : 'border border-line-2 hover:border-line'
      }`}
    >
      {/* Moldura dupla: o cartão tem border, a foto tem a sua. */}
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-line-2 bg-s-low">
        {url && (
          <img
            src={url}
            alt={titulo}
            // Grayscale a navegar; a cor volta quando a peça é o foco.
            className={`h-full w-full object-contain transition-[filter] duration-200 group-hover:grayscale-0 ${
              selecionada ? 'grayscale-0' : 'grayscale'
            }`}
            loading="lazy"
          />
        )}

        <span className="micro absolute bottom-1 left-1 border border-line bg-white px-1.5 py-0.5 text-[10px] text-ink">
          {CATEGORIA_LABELS[peca.categoria]}
        </span>

        {selecionada && (
          <span className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center bg-ink text-bg">
            <Simbolo nome="check" cheio className="text-[16px]" />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 px-0.5 pt-2.5">
        <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] text-ink uppercase">
          {titulo}
        </p>
        <p className="micro truncate">
          {[peca.marca, peca.cor].filter(Boolean).join(' · ') || '—'}
        </p>
        <div className="micro flex items-center gap-1.5">
          <span title={`Warmth ${peca.warmth} de 5`} className="tracking-[0.1em]">
            <span className="text-ink">{'•'.repeat(peca.warmth)}</span>
            <span className="text-ink-3">{'•'.repeat(5 - peca.warmth)}</span>
          </span>
          {peca.waterproof && <span title="Impermeável">imperm.</span>}
        </div>
      </div>
    </button>
  )
}
