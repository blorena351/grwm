import { Simbolo } from '../../components/Simbolo'
import { weatherIcon, weatherLabel } from '../../components/WeatherBadge'
import type { DailyWeather } from '../../types'
import { diaDaSemanaCurto } from './datas'
import { resumoDaPrevisao, temperaturaMedia } from './resumo'

const grau = (t: number) => `${Math.round(t)}°`

/** `micro` sobre fundo escuro — a utility traz `text-ink-2`, que aqui não lê. */
const MICRO_INVERTIDO =
  'text-[12px] leading-4 font-medium tracking-[0.05em] uppercase'

interface Props {
  destino: string
  /** Intervalo já formatado (ex. "27 jul. – 30 jul."). */
  intervalo: string
  /** Dias da viagem com previsão disponível, por ordem. */
  dias: DailyWeather[]
}

/** Cartão de previsão invertido: o único bloco de tinta cheia da página. */
export function CartaoPrevisao({ destino, intervalo, dias }: Props) {
  return (
    <section className="bg-ink text-bg">
      <div className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-1">
          <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.1em] uppercase">
            {destino}
          </p>
          <p className={`${MICRO_INVERTIDO} text-bg/60`}>{intervalo}</p>
        </div>

        <div className="flex items-end gap-4">
          <p className="text-[64px] leading-[0.9] font-bold tracking-[-0.04em]">
            {grau(temperaturaMedia(dias))}
          </p>
          <p className={`${MICRO_INVERTIDO} pb-2 text-bg/60`}>
            Média
            <br />
            do período
          </p>
        </div>

        <p className="text-[16px] leading-6 text-bg/90">
          {resumoDaPrevisao(dias)}
        </p>
      </div>

      {/* Fila de dias: rola na horizontal, sem barra à vista. */}
      <ul className="sem-scrollbar flex gap-2 overflow-x-auto border-t border-bg/20 p-5">
        {dias.map((dia) => (
          <li
            key={dia.date}
            className="flex min-w-[68px] shrink-0 flex-col items-center gap-2 border border-bg/25 px-3 py-3"
            title={weatherLabel(dia.weatherCode)}
          >
            <span className={`${MICRO_INVERTIDO} text-bg/60`}>
              {diaDaSemanaCurto(dia.date)}
            </span>
            <Simbolo nome={weatherIcon(dia.weatherCode)} className="text-[24px]" />
            <span className="text-[18px] leading-none font-semibold tracking-[-0.02em]">
              {grau(dia.tMax)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
