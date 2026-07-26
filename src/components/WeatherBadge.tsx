import { Simbolo } from './Simbolo'
import type { DailyWeather } from '../types'

/** Descrição por código WMO (Open-Meteo `weather_code`). */
const WMO: Record<number, string> = {
  0: 'Céu limpo',
  1: 'Pouco nublado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Nevoeiro',
  48: 'Nevoeiro com geada',
  51: 'Chuvisco fraco',
  53: 'Chuvisco',
  55: 'Chuvisco forte',
  56: 'Chuvisco gelado',
  57: 'Chuvisco gelado forte',
  61: 'Chuva fraca',
  63: 'Chuva',
  65: 'Chuva forte',
  66: 'Chuva gelada',
  67: 'Chuva gelada forte',
  71: 'Neve fraca',
  73: 'Neve',
  75: 'Neve forte',
  77: 'Grãos de neve',
  80: 'Aguaceiros fracos',
  81: 'Aguaceiros',
  82: 'Aguaceiros fortes',
  85: 'Aguaceiros de neve',
  86: 'Aguaceiros de neve fortes',
  95: 'Trovoada',
  96: 'Trovoada com granizo',
  99: 'Trovoada com granizo forte',
}

export function weatherLabel(code: number): string {
  return WMO[code] ?? 'Sem descrição'
}

/** Ícone Material Symbols por código WMO. Vários códigos partilham ícone —
    a precisão fica na descrição (`weatherLabel`). */
const ICONES: Record<number, string> = {
  0: 'wb_sunny',
  1: 'partly_cloudy_day',
  2: 'partly_cloudy_day',
  3: 'cloud',
  45: 'foggy',
  48: 'foggy',
  51: 'rainy',
  53: 'rainy',
  55: 'rainy',
  56: 'rainy',
  57: 'rainy',
  61: 'rainy',
  63: 'rainy',
  65: 'rainy',
  66: 'rainy',
  67: 'rainy',
  71: 'weather_snowy',
  73: 'weather_snowy',
  75: 'weather_snowy',
  77: 'weather_snowy',
  80: 'rainy',
  81: 'rainy',
  82: 'rainy',
  85: 'weather_snowy',
  86: 'weather_snowy',
  95: 'thunderstorm',
  96: 'thunderstorm',
  99: 'thunderstorm',
}

/** Nome do Material Symbol correspondente ao código WMO. */
export function weatherIcon(code: number): string {
  return ICONES[code] ?? 'cloud'
}

/** Acima deste valor a precipitação passa a ser informação a destacar. */
const PRECIP_RELEVANTE = 30

const grau = (t: number) => `${Math.round(t)}°`

interface Props {
  weather: DailyWeather
  /** Etiqueta acima da descrição (ex. "Hoje", "Seg, 27").  */
  titulo?: string
  className?: string
}

export function WeatherBadge({ weather, titulo, className = '' }: Props) {
  const chuvoso = weather.precipProb >= PRECIP_RELEVANTE

  return (
    <div className={`border border-line-2 bg-white p-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <Simbolo
            nome={weatherIcon(weather.weatherCode)}
            className="shrink-0 text-[32px] text-ink"
          />
          <div className="min-w-0">
            {titulo && <p className="micro">{titulo}</p>}
            <p className="micro mt-0.5 truncate text-ink">
              {weatherLabel(weather.weatherCode)}
            </p>
          </div>
        </div>

        {chuvoso && (
          <p
            className="micro shrink-0 border border-line px-2 py-1 text-ink"
            title="Probabilidade de precipitação"
          >
            Chuva {Math.round(weather.precipProb)}%
          </p>
        )}
      </div>

      {/* `truncate` mantém as duas temperaturas na mesma linha a 375px. */}
      <p className="mt-3 truncate text-[34px] leading-none font-bold tracking-[-0.03em] text-ink">
        {grau(weather.tMin)} – {grau(weather.tMax)}
      </p>

      <p className="micro mt-2 truncate">
        sente-se {grau(weather.apparentMin)} – {grau(weather.apparentMax)}
      </p>
    </div>
  )
}
