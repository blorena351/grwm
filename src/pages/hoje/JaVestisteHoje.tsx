import { useState } from 'react'
import { EtiquetaOcasiao } from '../../components/SeletorOcasiao'
import { Simbolo } from '../../components/Simbolo'
import { usePhotoUrl } from '../../services/photos'
import type { CheckIn, Outfit } from '../../types'
import { horaCurta } from './datas'

const BOTAO_CONFIRMAR_MANTER =
  'flex-1 border border-bg px-4 py-2.5 text-[12px] leading-4 font-medium tracking-[0.05em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink'
const BOTAO_CONFIRMAR_REMOVER =
  'flex-1 border border-bg bg-bg px-4 py-2.5 text-[12px] leading-4 font-semibold tracking-[0.05em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg'

/** O que mostrar quando o outfit do registo já não existe — dizê-lo é melhor
    do que uma linha sem nome. */
function nomeDoRegisto(checkin: CheckIn, outfit: Outfit | undefined): string {
  if (outfit) return outfit.nome
  return checkin.outfitId === null
    ? 'Sem outfit'
    : 'Outfit já não está no catálogo'
}

interface LinhaProps {
  checkin: CheckIn
  outfit: Outfit | undefined
  aConfirmar: boolean
  onPedirRemover: () => void
  onCancelar: () => void
  onRemover: () => void
}

function Linha({
  checkin,
  outfit,
  aConfirmar,
  onPedirRemover,
  onCancelar,
  onRemover,
}: LinhaProps) {
  const url = usePhotoUrl(outfit?.foto)
  const nome = nomeDoRegisto(checkin, outfit)
  const hora = horaCurta(checkin.criadoEm)

  if (aConfirmar) {
    return (
      <li className="flex flex-col gap-3 border border-ink bg-ink p-4 text-bg">
        <p className="text-[16px] leading-tight font-semibold tracking-[-0.01em] uppercase">
          Remover este registo?
        </p>
        <p className="text-[13px] leading-relaxed text-s-high">
          O outfit fica no catálogo — só apagas o registo de o teres vestido
          hoje.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className={BOTAO_CONFIRMAR_MANTER}
          >
            Manter
          </button>
          <button
            type="button"
            onClick={onRemover}
            className={BOTAO_CONFIRMAR_REMOVER}
          >
            Remover
          </button>
        </div>
      </li>
    )
  }

  return (
    <li className="flex items-center gap-3 border border-line-2 bg-white p-2">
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

      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] text-ink uppercase">
          {nome}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {/* Os check-ins anteriores à v3 não têm ocasião — sem etiqueta. */}
          {checkin.ocasiao && <EtiquetaOcasiao ocasiao={checkin.ocasiao} />}
          {hora && <span className="micro">{hora}</span>}
        </div>
      </div>

      <button
        type="button"
        onClick={onPedirRemover}
        aria-label={`Remover o registo de ${nome}`}
        className="shrink-0 border border-line-2 p-2 text-ink-2 transition-colors hover:border-line hover:bg-ink hover:text-bg"
      >
        <Simbolo nome="delete" className="text-[18px]" />
      </button>
    </li>
  )
}

interface Props {
  /** Check-ins de hoje, por ordem cronológica. */
  checkins: CheckIn[]
  /** Catálogo completo, para resolver o outfit de cada registo. */
  outfits: Outfit[]
  onRemover: (id: number) => void
}

/**
 * "Já vestiste hoje" — o que já foi vestido hoje, em linhas compactas. Cada
 * uma pode ser removida (um engano tem de ser desfazível), com confirmação
 * inline invertida.
 */
export function JaVestisteHoje({ checkins, outfits, onRemover }: Props) {
  const [aConfirmar, setAConfirmar] = useState<number | null>(null)

  return (
    <ul className="flex flex-col gap-1.5">
      {checkins.map((checkin) => (
        <Linha
          key={checkin.id}
          checkin={checkin}
          outfit={outfits.find((o) => o.id === checkin.outfitId)}
          aConfirmar={checkin.id !== undefined && aConfirmar === checkin.id}
          onPedirRemover={() => setAConfirmar(checkin.id ?? null)}
          onCancelar={() => setAConfirmar(null)}
          onRemover={() => {
            if (checkin.id !== undefined) onRemover(checkin.id)
            setAConfirmar(null)
          }}
        />
      ))}
    </ul>
  )
}
