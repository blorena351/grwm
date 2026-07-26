import type { ReactNode } from 'react'
import { usePhotoUrl } from '../services/photos'
import { CATEGORIA_LABELS, type Outfit, type Peca } from '../types'
import { Simbolo } from './Simbolo'

interface Props {
  outfit: Outfit
  /** Peças que compõem o outfit (já resolvidas a partir de `pecaIds`). */
  pecas: Peca[]
  onClick?: (outfit: Outfit) => void
  /** Canto superior esquerdo da foto — ex. score da sugestão. */
  badge?: ReactNode
  /** Zona de acções no fundo do cartão. */
  acoes?: ReactNode
  /** Estado do coração. Se omitido, usa `outfit.favorito`. */
  favorito?: boolean
  /** O coração só aparece quando há como o alternar. */
  onToggleFavorito?: (outfit: Outfit) => void
}

export function OutfitCard({
  outfit,
  pecas,
  onClick,
  badge,
  acoes,
  favorito,
  onToggleFavorito,
}: Props) {
  const url = usePhotoUrl(outfit.foto)
  const marcado = favorito ?? outfit.favorito

  return (
    <div className="group relative flex flex-col border border-line-2 bg-bg p-2 transition-colors hover:border-line">
      <button
        type="button"
        disabled={!onClick}
        onClick={onClick ? () => onClick(outfit) : undefined}
        className="block w-full text-left disabled:cursor-default"
      >
        {/* Moldura dupla: o cartão tem border, a foto tem a sua. */}
        <div className="relative aspect-[3/4] w-full overflow-hidden border border-line-2 bg-s-low">
          {url && (
            <img
              src={url}
              alt={outfit.nome}
              className="h-full w-full object-contain grayscale transition-[filter] duration-200 group-hover:grayscale-0"
              loading="lazy"
            />
          )}
          {badge && <div className="absolute top-0 left-0">{badge}</div>}
        </div>

        <div className="flex flex-col gap-1 px-0.5 pt-2.5">
          <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] text-ink uppercase">
            {outfit.nome}
          </p>
          <p className="micro">
            {pecas.length} {pecas.length === 1 ? 'peça' : 'peças'}
          </p>
          <p className="micro truncate">
            {pecas.length > 0
              ? pecas.map((p) => p.nome?.trim() || CATEGORIA_LABELS[p.categoria]).join(' · ')
              : 'Sem peças associadas'}
          </p>
        </div>
      </button>

      {/* Fora do <button> do cartão: um botão não pode conter outro. */}
      {onToggleFavorito && (
        <button
          type="button"
          onClick={() => onToggleFavorito(outfit)}
          aria-pressed={marcado}
          aria-label={marcado ? 'Remover dos favoritos' : 'Marcar como favorito'}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center border border-line bg-bg/90 text-ink transition-colors hover:bg-ink hover:text-bg"
        >
          <Simbolo nome="favorite" cheio={marcado} className="text-[18px]" />
        </button>
      )}

      {acoes && (
        <div className="mt-2.5 flex gap-2 border-t border-line-2 px-0.5 pt-2.5">
          {acoes}
        </div>
      )}
    </div>
  )
}
