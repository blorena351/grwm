import { useCallback, useEffect, useState } from 'react'
import { useLocation, type LocalManual } from '../../services/location'
import { getForecast } from '../../services/weather'
import type { DailyWeather } from '../../types'

export type EstadoTempo =
  /** À espera das coordenadas do browser. */
  | 'localizacao'
  /** Já há coordenadas, a buscar a previsão. */
  | 'loading'
  | 'ok'
  /** Sem coordenadas e sem última posição guardada. */
  | 'sem-localizacao'
  /** A API de meteorologia falhou. */
  | 'erro'

export interface TempoHoje {
  weather: DailyWeather | null
  estado: EstadoTempo
  /** Mensagem pronta a mostrar — aviso de localização aproximada ou erro. */
  erro: string | null
  /** Repete só o pedido de meteorologia (a localização é retentada remontando). */
  recarregar: () => void
  /** Nome da cidade quando a localização foi definida à mão. */
  localManual: string | null
  /** Define a cidade à mão — plano B quando o browser não dá localização. */
  definirLocalManual: (local: LocalManual) => void
  /** Volta a pedir a localização ao browser. */
  usarLocalizacaoAutomatica: () => void
}

/**
 * Localização + previsão do dia, reduzidas ao que a página Hoje precisa.
 * `hoje` é a data local (YYYY-MM-DD); se a previsão não trouxer esse dia
 * (viagem entre fusos), usa o primeiro dia devolvido.
 */
export function useTempoHoje(hoje: string): TempoHoje {
  const {
    coords,
    status: statusLocalizacao,
    erro: erroLocalizacao,
    nomeManual,
    definirManual,
    usarAutomatica,
  } = useLocation()
  const [weather, setWeather] = useState<DailyWeather | null>(null)
  const [erroTempo, setErroTempo] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)

  const lat = coords?.lat
  const lon = coords?.lon

  useEffect(() => {
    if (lat === undefined || lon === undefined) return
    let ativo = true
    setErroTempo(null)

    getForecast(lat, lon, 1)
      .then((dias) => {
        if (!ativo) return
        const dia = dias.find((d) => d.date === hoje) ?? dias[0]
        if (dia) setWeather(dia)
        else setErroTempo('A previsão não devolveu dados para hoje.')
      })
      .catch(() => {
        if (ativo) setErroTempo('Não foi possível obter a meteorologia.')
      })

    return () => {
      ativo = false
    }
  }, [lat, lon, hoje, tentativa])

  const recarregar = useCallback(() => setTentativa((t) => t + 1), [])

  // Mudar de localização invalida a previsão que estava no ecrã. O `recarregar`
  // é preciso porque as coordenadas podem não mudar (mesma cidade, ou volta ao
  // automático a partir da última conhecida) e sem ele nada voltava a buscar.
  const definirLocalManual = useCallback(
    (local: LocalManual) => {
      setWeather(null)
      setErroTempo(null)
      definirManual(local)
      recarregar()
    },
    [definirManual, recarregar],
  )

  const usarLocalizacaoAutomatica = useCallback(() => {
    setWeather(null)
    setErroTempo(null)
    usarAutomatica()
    recarregar()
  }, [usarAutomatica, recarregar])

  let estado: EstadoTempo
  if (weather) estado = 'ok'
  else if (erroTempo) estado = 'erro'
  else if (statusLocalizacao === 'error') estado = 'sem-localizacao'
  else if (lat === undefined) estado = 'localizacao'
  else estado = 'loading'

  return {
    weather,
    estado,
    erro: erroTempo ?? erroLocalizacao,
    recarregar,
    localManual: statusLocalizacao === 'manual' ? nomeManual : null,
    definirLocalManual,
    usarLocalizacaoAutomatica,
  }
}
