import type { DailyWeather } from '../types'

const BASE = 'https://api.open-meteo.com/v1/forecast'

/** Open-Meteo dá previsão diária até 16 dias. */
export const MAX_FORECAST_DAYS = 16

const DAILY_FIELDS = [
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_min',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'weather_code',
].join(',')

interface ForecastResponse {
  daily: {
    time: string[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    apparent_temperature_max: (number | null)[]
    apparent_temperature_min: (number | null)[]
    precipitation_probability_max: (number | null)[]
    wind_speed_10m_max: (number | null)[]
    weather_code: (number | null)[]
  }
}

const num = (v: number | null | undefined) => v ?? 0

const ehNumero = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v)

/**
 * Previsão diária para uma coordenada.
 * `dias` é limitado a {@link MAX_FORECAST_DAYS} — a API não dá mais.
 *
 * Dias sem previsão real (a API devolve as temperaturas a `null` no último dia
 * quando ainda não há dados) são descartados — senão entravam como um dia falso
 * de 0°. Quem consome trata a falta de dias como dia sem previsão.
 */
export async function getForecast(
  lat: number,
  lon: number,
  dias = 7,
): Promise<DailyWeather[]> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: DAILY_FIELDS,
    timezone: 'auto',
    forecast_days: String(Math.min(Math.max(dias, 1), MAX_FORECAST_DAYS)),
  })

  const res = await fetch(`${BASE}?${params}`)
  if (!res.ok) throw new Error(`Falha ao obter previsão (${res.status})`)

  const { daily } = (await res.json()) as ForecastResponse
  return daily.time.flatMap((date, i) => {
    const tMin = daily.temperature_2m_min[i]
    const tMax = daily.temperature_2m_max[i]
    const apparentMin = daily.apparent_temperature_min[i]
    const apparentMax = daily.apparent_temperature_max[i]

    // Sem as quatro temperaturas não há dia — o resto (chuva, vento, código)
    // pode faltar sem estragar a sugestão.
    if (
      !ehNumero(tMin) ||
      !ehNumero(tMax) ||
      !ehNumero(apparentMin) ||
      !ehNumero(apparentMax)
    ) {
      return []
    }

    return [
      {
        date,
        tMin,
        tMax,
        apparentMin,
        apparentMax,
        precipProb: num(daily.precipitation_probability_max[i]),
        windMax: num(daily.wind_speed_10m_max[i]),
        weatherCode: num(daily.weather_code[i]),
      },
    ]
  })
}
