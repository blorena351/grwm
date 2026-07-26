import { Simbolo } from '../../components/Simbolo'
import { CATEGORIA_LABELS, type Peca } from '../../types'
import { Miniatura } from './Miniatura'

export interface ItemChecklist {
  peca: Peca
  feito: boolean
  /** Nº de dias do plano em que a peça é usada. */
  usos: number
}

interface Props {
  itens: ItemChecklist[]
  onAlternar: (pecaId: number) => void
  onAdicionar: () => void
}

/** Checklist de mala: marcar persiste na viagem (ver ViagemDetalhe). */
export function MalaChecklist({ itens, onAlternar, onAdicionar }: Props) {
  const feitos = itens.filter((i) => i.feito).length

  return (
    <section className="flex flex-col gap-3 border-t border-line-2 pt-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="micro">Mala</h2>
        <p className="micro text-ink">
          {feitos}/{itens.length} na mala
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {itens.map(({ peca, feito, usos }) => {
          const titulo = peca.nome?.trim() || CATEGORIA_LABELS[peca.categoria]
          const detalhe = [usos > 1 ? `Em ${usos} looks` : '', peca.marca]
            .filter(Boolean)
            .join(' · ')

          return (
            <li key={peca.id}>
              <button
                type="button"
                aria-pressed={feito}
                onClick={() => peca.id !== undefined && onAlternar(peca.id)}
                className="flex w-full items-center gap-3 border border-line-2 bg-s p-2 text-left transition-colors hover:border-line hover:bg-s-high"
              >
                <Simbolo
                  nome={feito ? 'check_box' : 'check_box_outline_blank'}
                  cheio={feito}
                  className="ml-1 shrink-0 text-[24px] text-ink"
                />
                <Miniatura
                  foto={peca.foto}
                  alt={titulo}
                  className="h-11 w-11"
                />
                <div className="min-w-0 flex-1 pr-1">
                  <p
                    className={`truncate text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase ${
                      feito ? 'text-ink-2 line-through' : 'text-ink'
                    }`}
                  >
                    {titulo}
                  </p>
                  {detalhe && <p className="micro mt-0.5 truncate">{detalhe}</p>}
                </div>
              </button>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        onClick={onAdicionar}
        className="micro flex items-center justify-center gap-2 border border-dashed border-line py-3.5 text-ink transition-colors hover:bg-ink hover:text-bg"
      >
        <Simbolo nome="add" className="text-[18px]" />
        Adicionar item
      </button>
    </section>
  )
}
