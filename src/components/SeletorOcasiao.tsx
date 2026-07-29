import { OCASIAO_LABELS } from '../types'
import type { Ocasiao } from '../types'
import { Simbolo } from './Simbolo'

/**
 * Ordem do seletor (grelha 2×2) e ícone de cada ocasião.
 *
 * Os nomes dos ícones ficam aqui em literais `simbolo:` — é assim que o
 * teste-sentinela do subset da fonte (`scripts/icones.test.mjs`) os encontra.
 * Um ícone usado sem estar em `scripts/icones.json` renderiza em silêncio como
 * o nome por extenso.
 */
const OPCOES: { ocasiao: Ocasiao; simbolo: string }[] = [
  { ocasiao: 'casual', simbolo: 'weekend' },
  { ocasiao: 'desporto', simbolo: 'directions_run' },
  { ocasiao: 'evento', simbolo: 'celebration' },
  { ocasiao: 'formal', simbolo: 'work' },
]

const SIMBOLOS = Object.fromEntries(
  OPCOES.map(({ ocasiao, simbolo }) => [ocasiao, simbolo]),
) as Record<Ocasiao, string>

interface Props {
  onEscolher: (ocasiao: Ocasiao) => void
  /** Marcada como ativa (ex. a ocasião da proposta em curso). */
  ativa?: Ocasiao
  className?: string
}

/**
 * "O que vais fazer?" — grelha 2×2 de ocasiões. Botões retangulares com
 * hairline; press e ocasião ativa invertem para tinta cheia.
 */
export function SeletorOcasiao({ onEscolher, ativa, className = '' }: Props) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${className}`}>
      {OPCOES.map(({ ocasiao, simbolo }) => {
        const selecionada = ocasiao === ativa
        return (
          <button
            key={ocasiao}
            type="button"
            onClick={() => onEscolher(ocasiao)}
            aria-pressed={selecionada}
            className={`flex flex-col items-center justify-center gap-2 border px-4 py-6 transition-colors ${
              selecionada
                ? 'border-ink bg-ink text-bg'
                : 'border-line-2 bg-bg text-ink hover:border-line hover:bg-ink hover:text-bg active:bg-ink active:text-bg'
            }`}
          >
            <Simbolo
              nome={simbolo}
              cheio={selecionada}
              className="text-[28px]"
            />
            <span className="text-[14px] leading-5 font-semibold tracking-[0.1em] uppercase">
              {OCASIAO_LABELS[ocasiao]}
            </span>
          </button>
        )
      })}
    </div>
  )
}

interface EtiquetaProps {
  ocasiao: Ocasiao
  className?: string
}

/**
 * Chip só de leitura com o ícone e o nome da ocasião — para as linhas de "já
 * vestiste hoje" e para o cabeçalho da proposta. Um outfit sem ocasiões não
 * tem etiqueta: quem mostra isso usa `descreverOcasioes` (src/lib/ocasioes.ts),
 * que diz "todas as ocasiões".
 */
export function EtiquetaOcasiao({ ocasiao, className = '' }: EtiquetaProps) {
  const simbolo = SIMBOLOS[ocasiao]
  return (
    <span
      className={`micro inline-flex items-center gap-1 border border-line-2 px-2 py-1 ${className}`}
    >
      <Simbolo nome={simbolo} className="text-[14px]" />
      {OCASIAO_LABELS[ocasiao]}
    </span>
  )
}
