import { afterEach, describe, expect, it, vi } from 'vitest'
import { getForecast } from './weather'

/** Resposta OK da Open-Meteo com o bloco `daily` dado. */
function resposta(daily: Record<string, unknown[]>) {
  return {
    ok: true,
    json: async () => ({ daily }),
  } as Response
}

function mockFetch(res: Response) {
  const fetchMock = vi.fn(async (_url: RequestInfo | URL) => res)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getForecast', () => {
  it('mapeia os dias com previsão', async () => {
    mockFetch(
      resposta({
        time: ['2026-07-26', '2026-07-27'],
        temperature_2m_min: [16, 17],
        temperature_2m_max: [28, 29],
        apparent_temperature_min: [15, 16],
        apparent_temperature_max: [30, 31],
        precipitation_probability_max: [10, 60],
        wind_speed_10m_max: [12, 20],
        weather_code: [0, 61],
      }),
    )

    const dias = await getForecast(38.7, -9.1, 2)

    expect(dias).toEqual([
      {
        date: '2026-07-26',
        tMin: 16,
        tMax: 28,
        apparentMin: 15,
        apparentMax: 30,
        precipProb: 10,
        windMax: 12,
        weatherCode: 0,
      },
      {
        date: '2026-07-27',
        tMin: 17,
        tMax: 29,
        apparentMin: 16,
        apparentMax: 31,
        precipProb: 60,
        windMax: 20,
        weatherCode: 61,
      },
    ])
  })

  it('descarta o último dia quando ainda não há previsão (temperaturas a null)', async () => {
    mockFetch(
      resposta({
        time: ['2026-07-26', '2026-07-27'],
        temperature_2m_min: [16, null],
        temperature_2m_max: [28, null],
        apparent_temperature_min: [15, null],
        apparent_temperature_max: [30, null],
        precipitation_probability_max: [10, null],
        wind_speed_10m_max: [12, null],
        weather_code: [0, null],
      }),
    )

    const dias = await getForecast(38.7, -9.1, 2)

    expect(dias.map((d) => d.date)).toEqual(['2026-07-26'])
  })

  it('basta uma temperatura a null para o dia não contar', async () => {
    mockFetch(
      resposta({
        time: ['2026-07-26'],
        temperature_2m_min: [16],
        temperature_2m_max: [28],
        apparent_temperature_min: [15],
        apparent_temperature_max: [null],
        precipitation_probability_max: [10],
        wind_speed_10m_max: [12],
        weather_code: [0],
      }),
    )

    expect(await getForecast(38.7, -9.1, 1)).toEqual([])
  })

  it('num dia válido, chuva/vento/código a null valem 0', async () => {
    mockFetch(
      resposta({
        time: ['2026-07-26'],
        temperature_2m_min: [16],
        temperature_2m_max: [28],
        apparent_temperature_min: [15],
        apparent_temperature_max: [30],
        precipitation_probability_max: [null],
        wind_speed_10m_max: [null],
        weather_code: [null],
      }),
    )

    const [dia] = await getForecast(38.7, -9.1, 1)
    expect(dia).toMatchObject({ precipProb: 0, windMax: 0, weatherCode: 0 })
  })

  it('pede no máximo 16 dias — a API não dá mais', async () => {
    const fetchMock = mockFetch(
      resposta({
        time: [],
        temperature_2m_min: [],
        temperature_2m_max: [],
        apparent_temperature_min: [],
        apparent_temperature_max: [],
        precipitation_probability_max: [],
        wind_speed_10m_max: [],
        weather_code: [],
      }),
    )

    await getForecast(38.7, -9.1, 30)

    expect(String(fetchMock.mock.calls[0][0])).toContain('forecast_days=16')
  })

  it('erro HTTP rebenta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500 }) as Response),
    )

    await expect(getForecast(38.7, -9.1)).rejects.toThrow(/500/)
  })
})
