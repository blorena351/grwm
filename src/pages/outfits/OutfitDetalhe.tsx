import { useState } from 'react'
import { EtiquetaOcasiao } from '../../components/SeletorOcasiao'
import { Simbolo } from '../../components/Simbolo'
import { usePhotoUrl } from '../../services/photos'
import { CATEGORIA_LABELS, OCASIOES, type Outfit, type Peca } from '../../types'
import { nomeDaPeca, tagsDoOutfit } from './filtros'

interface Props {
  outfit: Outfit
  /** Peças já resolvidas a partir de `outfit.pecaIds`. */
  pecas: Peca[]
  onEditar: () => void
  onApagar: () => void
  onToggleFavorito: () => void
  onVoltar: () => void
}

export function OutfitDetalhe({
  outfit,
  pecas,
  onEditar,
  onApagar,
  onToggleFavorito,
  onVoltar,
}: Props) {
  const url = usePhotoUrl(outfit.foto)
  const [aConfirmarApagar, setAConfirmarApagar] = useState(false)
  const tags = tagsDoOutfit(pecas)
  // Pela ordem canónica, independentemente da ordem em que foram marcadas.
  const ocasioes = OCASIOES.filter((o) => (outfit.ocasioes ?? []).includes(o))

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-3 border-b border-line-2 pb-4">
        <button
          type="button"
          onClick={onVoltar}
          className="micro flex items-center gap-1 transition-colors hover:text-ink"
        >
          <Simbolo nome="arrow_back" className="text-[18px]" />
          Outfits
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFavorito}
            aria-pressed={outfit.favorito}
            aria-label={
              outfit.favorito ? 'Remover dos favoritos' : 'Marcar como favorito'
            }
            className="flex h-10 w-10 items-center justify-center border border-line text-ink transition-colors hover:bg-ink hover:text-bg"
          >
            <Simbolo
              nome="favorite"
              cheio={outfit.favorito}
              className="text-[20px]"
            />
          </button>
          <button
            type="button"
            onClick={onEditar}
            className="btn-secundario py-2"
          >
            <Simbolo nome="edit" className="text-[16px]" />
            Editar
          </button>
        </div>
      </header>

      {/* Detalhe é a cores: aqui a cor da peça é informação. */}
      <div className="aspect-[3/4] w-full overflow-hidden border border-line-2 bg-s-low">
        {url && (
          <img
            src={url}
            alt={outfit.nome}
            className="h-full w-full object-contain"
          />
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="titulo-pagina">{outfit.nome}</h1>

        <div className="flex flex-wrap items-center gap-2">
          {ocasioes.length === 0 ? (
            <span className="micro border border-line-2 px-2 py-1">
              Todas as ocasiões
            </span>
          ) : (
            ocasioes.map((ocasiao) => (
              <EtiquetaOcasiao key={ocasiao} ocasiao={ocasiao} />
            ))
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="micro border border-line-2 px-3 py-1.5 text-ink-2"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <section className="flex flex-col gap-3 border-t border-line-2 pt-5">
        <h2 className="micro">
          Peças · {pecas.length}
        </h2>
        {pecas.length === 0 ? (
          <p className="text-[13px] text-ink-2">
            Este outfit não tem peças associadas. Edita-o para as escolher.
          </p>
        ) : (
          <ul className="flex flex-col">
            {pecas.map((peca) => (
              <li
                key={peca.id}
                className="flex items-baseline justify-between gap-3 border-b border-line-2 px-1 py-3 transition-colors hover:bg-ink hover:text-bg"
              >
                <span className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase">
                  {nomeDaPeca(peca)}
                </span>
                <span className="shrink-0 text-[12px] leading-4 font-medium tracking-[0.05em] uppercase opacity-70">
                  {CATEGORIA_LABELS[peca.categoria]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {aConfirmarApagar ? (
        <div className="flex flex-col gap-3 border border-ink bg-ink p-4 text-bg">
          <p className="text-[20px] leading-tight font-semibold tracking-[-0.01em] uppercase">
            Apagar este outfit?
          </p>
          <p className="text-[13px] leading-relaxed text-s-high">
            As peças ficam no catálogo. Esta acção não pode ser desfeita.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAConfirmarApagar(false)}
              className="flex-1 border border-bg px-4 py-2.5 text-[12px] leading-4 font-medium tracking-[0.05em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink"
            >
              Manter
            </button>
            <button
              type="button"
              onClick={onApagar}
              className="flex-1 border border-bg bg-bg px-4 py-2.5 text-[12px] leading-4 font-semibold tracking-[0.05em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg"
            >
              Apagar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAConfirmarApagar(true)}
          className="btn-discreto self-center text-ink"
        >
          Apagar outfit
        </button>
      )}
    </div>
  )
}
