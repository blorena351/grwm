import { usePhotoUrl } from '../../services/photos'
import type { DiaViagem } from '../../engine/suggest'
import { formatarDataCurta, numeroDeDias } from './datas'

interface Props {
  /** Dias do plano, por ordem. */
  dias: DiaViagem[]
  /** Primeiro dia da viagem — numera os looks ("DIA 1"). */
  dataInicio: string
  /** Nº de peças por outfit, por id. */
  pecasPorOutfit: Map<number, number>
}

/** Grelha dos looks planeados, um por dia com previsão. */
export function LooksPlaneados({ dias, dataInicio, pecasPorOutfit }: Props) {
  return (
    <section className="flex flex-col gap-3 border-t border-line-2 pt-6">
      <h2 className="micro">Looks planeados</h2>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {dias.map((dia) => (
          <li key={dia.date}>
            <Look
              dia={dia}
              numero={numeroDeDias(dataInicio, dia.date)}
              nPecas={
                dia.outfit?.id !== undefined
                  ? (pecasPorOutfit.get(dia.outfit.id) ?? 0)
                  : 0
              }
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Look({
  dia,
  numero,
  nPecas,
}: {
  dia: DiaViagem
  numero: number
  nPecas: number
}) {
  const url = usePhotoUrl(dia.outfit?.foto)
  const badge = `Dia ${numero} — ${formatarDataCurta(dia.date)}`

  return (
    <div className="flex h-full flex-col border border-line-2 bg-bg p-2">
      <div className="relative aspect-[3/4] w-full overflow-hidden border border-line-2 bg-s-low">
        {/* Cor normal: aqui a foto é para identificar o look, não para browsing. */}
        {url && (
          <img
            src={url}
            alt={dia.outfit?.nome ?? ''}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        )}

        <span className="micro absolute top-1 left-1 bg-ink px-1.5 py-1 text-[10px] text-bg">
          {badge}
        </span>
      </div>

      <div className="flex flex-col gap-1 px-0.5 pt-2.5">
        <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] text-ink uppercase">
          {dia.outfit?.nome ?? 'Sem look adequado'}
        </p>
        <p className="micro truncate">
          {dia.outfit
            ? `${nPecas} ${nPecas === 1 ? 'peça' : 'peças'}`
            : 'Nenhum outfit servia este dia'}
        </p>
      </div>
    </div>
  )
}
