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
        {/* Só a marca (a cor saiu do modelo na v4). Sem marca fica o travessão
            e não o vazio: a linha ocupa a mesma altura em todos os cartões e a
            grelha não fica aos degraus — é o mesmo `—` que o detalhe usa para
            um campo por preencher. */}
        <p className="micro truncate">{peca.marca || '—'}</p>
        {/* O warmth saiu do cartão na v4: deixou de ser coisa que o utilizador
            escreve (é derivado ao guardar), e um indicador que ninguém controla
            nem sabe ler não tem lugar na grelha. Só o impermeável fica — esse
            ainda se escolhe no formulário. Sem ele não se reserva linha: os
            cartões são top-aligned e a grelha estica-os por linha, por isso a
            ausência não desalinha nada. */}
        {peca.waterproof && <p className="micro truncate">imperm.</p>}
      </div>
    </button>
  )
}
