import type { ReactNode } from 'react'
import { usePhotoUrl } from '../../services/photos'
import { CATEGORIA_LABELS, type Outfit, type Peca } from '../../types'

/** Linha informativa de uma peça do outfit — sem navegação, só contexto. */
function LinhaPeca({ peca }: { peca: Peca }) {
  const url = usePhotoUrl(peca.foto)

  return (
    <li className="group flex items-center gap-3 border border-line-2 bg-white p-2 text-ink transition-colors hover:border-line hover:bg-ink hover:text-bg">
      <div className="h-14 w-11 shrink-0 overflow-hidden border border-line-2 bg-s-low">
        {url && (
          <img
            src={url}
            alt=""
            className="h-full w-full object-contain"
            loading="lazy"
          />
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase">
          {peca.nome?.trim() || CATEGORIA_LABELS[peca.categoria]}
        </p>
        <p className="micro mt-0.5 truncate group-hover:text-bg">
          {CATEGORIA_LABELS[peca.categoria]}
          {peca.marca.trim() && ` · ${peca.marca.trim()}`}
        </p>
      </div>
    </li>
  )
}

/** Tags das peças do outfit, sem repetições e pela ordem em que aparecem. */
function tagsDoOutfit(pecas: Peca[]): string[] {
  const vistas = new Set<string>()
  for (const peca of pecas) {
    for (const tag of peca.tags) {
      const limpa = tag.trim()
      if (limpa) vistas.add(limpa)
    }
  }
  return [...vistas]
}

interface Props {
  outfit: Outfit
  /** Peças que compõem o outfit (já resolvidas a partir de `pecaIds`). */
  pecas: Peca[]
  /** Etiqueta sobre a foto — ex. "Proposta". */
  badge: string
  /** Texto do bloco "Porquê este outfit?" (ver `porqueEsteOutfit`). */
  porque?: string
  /** Botões no fundo do bloco. */
  acoes?: ReactNode
}

/**
 * Outfit em destaque na página Hoje: foto **a cores** (aqui a cor é
 * informação, não decoração — ver DESIGN.md), nome, tags das peças,
 * explicação e lista das peças.
 */
export function OutfitDestaque({
  outfit,
  pecas,
  badge,
  porque,
  acoes,
}: Props) {
  const url = usePhotoUrl(outfit.foto)
  const tags = tagsDoOutfit(pecas)

  return (
    <article className="flex flex-col gap-4">
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-line bg-s-low">
        {url && (
          <img
            src={url}
            alt={outfit.nome}
            className="h-full w-full object-contain"
          />
        )}
        <p className="micro absolute top-0 left-0 border-r border-b border-line bg-bg px-3 py-1.5 text-ink">
          {badge}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink uppercase">
          {outfit.nome}
        </h3>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <li key={tag} className="micro border border-line-2 px-2 py-1">
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>

      {porque && (
        <div className="border-l-[3px] border-ink bg-s-low py-3 pr-3 pl-4">
          <p className="micro">Porquê este outfit?</p>
          <p className="mt-1.5 text-[14px] leading-6 text-ink-2">{porque}</p>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h4 className="micro">Peças deste outfit</h4>
        {pecas.length === 0 ? (
          <p className="text-[13px] text-ink-2">
            Este outfit não tem peças associadas.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {pecas.map((peca) => (
              <LinhaPeca key={peca.id} peca={peca} />
            ))}
          </ul>
        )}
      </section>

      {acoes && <div className="flex flex-col gap-2.5">{acoes}</div>}
    </article>
  )
}
