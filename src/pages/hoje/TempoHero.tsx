import { Simbolo } from '../../components/Simbolo'
import { weatherIcon, weatherLabel } from '../../components/WeatherBadge'
import type { DailyWeather } from '../../types'
import { sensacaoMedia } from './motivo'

/** Acima deste valor a precipitação passa a ser informação a destacar. */
const PRECIP_RELEVANTE = 30

const grau = (t: number) => `${Math.round(t)}°`

interface Props {
  weather: DailyWeather
  /** Nome da cidade quando foi definida à mão; `null` = automática. */
  localManual: string | null
  /** Aviso sob a previsão (meteorologia guardada, erro de rede…). */
  nota: string | null
  onMudarLocal: () => void
  onUsarAutomatica: () => void
}

/**
 * Previsão do dia em destaque. O número gigante é a **sensação térmica média**
 * (média de `apparentMin`/`apparentMax`) — é exactamente o valor que o motor
 * usa em `targetWarmth`, por isso o hero e o "porquê este outfit?" contam a
 * mesma história. Máx/mín reais ficam na linha de baixo.
 */
export function TempoHero({
  weather,
  localManual,
  nota,
  onMudarLocal,
  onUsarAutomatica,
}: Props) {
  const chuvoso = weather.precipProb >= PRECIP_RELEVANTE

  return (
    <section className="flex flex-col gap-2">
      <div className="border border-line-2 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="micro shrink-0 whitespace-nowrap">Previsão de hoje</p>
          <p className="micro flex min-w-0 items-center gap-1">
            <Simbolo nome="location_on" className="shrink-0 text-[14px]" />
            <span className="truncate">
              {localManual ?? 'Automática'}
            </span>
          </p>
        </div>

        <div className="mt-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[64px] leading-none font-bold tracking-[-0.04em] text-ink md:text-[80px]">
              {grau(sensacaoMedia(weather))}
            </p>
            <p className="micro mt-2">Sensação média</p>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-2 pb-1">
            <Simbolo
              nome={weatherIcon(weather.weatherCode)}
              className="text-[48px] text-ink"
            />
            <p className="micro max-w-[8.5rem] text-center text-ink">
              {weatherLabel(weather.weatherCode)}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-2 pt-3">
          <p className="micro text-ink">
            Máx {grau(weather.tMax)}
            <span className="px-2 text-line-2" aria-hidden="true">
              |
            </span>
            Mín {grau(weather.tMin)}
          </p>
          {chuvoso && (
            <p
              className="micro border border-line px-2 py-1 text-ink"
              title="Probabilidade de precipitação"
            >
              Chuva {Math.round(weather.precipProb)}%
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" onClick={onMudarLocal} className="btn-discreto">
          Mudar localização
        </button>
        {localManual && (
          <button
            type="button"
            onClick={onUsarAutomatica}
            className="btn-discreto"
          >
            Voltar ao automático
          </button>
        )}
      </div>

      {nota && <p className="text-[12px] text-ink-2">{nota}</p>}
    </section>
  )
}
