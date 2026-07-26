import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'grwm:last-location'

export interface Coords {
  lat: number
  lon: number
}

/** Cidade escolhida à mão pelo utilizador (ver `searchPlaces`). */
export interface LocalManual extends Coords {
  nome: string
}

export type LocationStatus =
  | 'idle'
  | 'loading'
  | 'ok'
  /** Última posição conhecida, porque a do browser falhou. */
  | 'fallback'
  /** Cidade definida à mão pelo utilizador. */
  | 'manual'
  | 'error'

interface Guardado extends Coords {
  nome?: string
  /** Marca de "definida à mão" — não voltar a pedir ao browser. */
  manual?: boolean
}

export interface LocationState {
  coords: Coords | null
  status: LocationStatus
  /** Mensagem pronta a mostrar quando `status` é `fallback`, `manual` ou `error`. */
  erro: string | null
  /** Nome da cidade quando `status` é `manual`. */
  nomeManual: string | null
  /** Grava uma cidade escolhida à mão e passa a usá-la. */
  definirManual: (local: LocalManual) => void
  /** Esquece a cidade manual e volta a pedir a localização ao browser. */
  usarAutomatica: () => void
}

/**
 * A Geolocation API só existe em contexto seguro (HTTPS ou localhost) — aberta
 * pelo IP da rede local falha sempre, sem sequer pedir permissão.
 */
const MSG_BLOQUEADA =
  'O browser bloqueia a localização fora de HTTPS ou localhost — define a cidade manualmente.'
const MSG_SEM_ACESSO =
  'Autoriza o acesso nas permissões do browser ou define a cidade manualmente.'

function readLast(): Guardado | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Guardado>
    if (typeof parsed.lat !== 'number' || typeof parsed.lon !== 'number') {
      return null
    }
    return {
      lat: parsed.lat,
      lon: parsed.lon,
      nome: typeof parsed.nome === 'string' ? parsed.nome : undefined,
      manual: parsed.manual === true,
    }
  } catch {
    return null
  }
}

function saveLast(guardado: Guardado) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guardado))
  } catch {
    // storage indisponível (modo privado) — segue sem cache
  }
}

function geolocalizacaoDisponivel(): boolean {
  return 'geolocation' in navigator && window.isSecureContext !== false
}

/**
 * Pede a localização ao browser. Se falhar, usa a última posição conhecida
 * guardada em localStorage (`status: 'fallback'`). O utilizador pode sempre
 * definir a cidade à mão (`definirManual`), que fica gravada e tem prioridade
 * sobre o browser até `usarAutomatica`.
 */
export function useLocation(): LocationState {
  const [dados, setDados] = useState<
    Pick<LocationState, 'coords' | 'status' | 'erro' | 'nomeManual'>
  >({ coords: null, status: 'idle', erro: null, nomeManual: null })
  const [pedido, setPedido] = useState(0)
  // Uma resposta tardia do browser não pode sobrepor-se à escolha manual.
  const manualRef = useRef(false)

  useEffect(() => {
    let ativo = true
    const ultima = readLast()

    if (ultima?.manual) {
      manualRef.current = true
      setDados({
        coords: { lat: ultima.lat, lon: ultima.lon },
        status: 'manual',
        erro: null,
        nomeManual: ultima.nome ?? null,
      })
      return
    }

    if (!geolocalizacaoDisponivel()) {
      setDados(
        ultima
          ? {
              coords: { lat: ultima.lat, lon: ultima.lon },
              status: 'fallback',
              erro: 'Localização indisponível — a usar a última conhecida.',
              nomeManual: null,
            }
          : {
              coords: null,
              status: 'error',
              erro: MSG_BLOQUEADA,
              nomeManual: null,
            },
      )
      return
    }

    setDados({
      coords: ultima ? { lat: ultima.lat, lon: ultima.lon } : null,
      status: 'loading',
      erro: null,
      nomeManual: null,
    })

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!ativo || manualRef.current) return
        const coords = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        }
        saveLast(coords)
        setDados({
          coords,
          status: 'ok',
          erro: null,
          nomeManual: null,
        })
      },
      () => {
        if (!ativo || manualRef.current) return
        setDados(
          ultima
            ? {
                coords: { lat: ultima.lat, lon: ultima.lon },
                status: 'fallback',
                erro: 'Sem acesso à localização — a usar a última conhecida.',
                nomeManual: null,
              }
            : {
                coords: null,
                status: 'error',
                erro: MSG_SEM_ACESSO,
                nomeManual: null,
              },
        )
      },
      { timeout: 10_000, maximumAge: 10 * 60_000 },
    )

    return () => {
      ativo = false
    }
  }, [pedido])

  const definirManual = useCallback((local: LocalManual) => {
    manualRef.current = true
    saveLast({ lat: local.lat, lon: local.lon, nome: local.nome, manual: true })
    setDados({
      coords: { lat: local.lat, lon: local.lon },
      status: 'manual',
      erro: null,
      nomeManual: local.nome,
    })
  }, [])

  const usarAutomatica = useCallback(() => {
    manualRef.current = false
    const ultima = readLast()
    // Mantém as coordenadas como última conhecida, mas sem a marca manual.
    if (ultima) saveLast({ lat: ultima.lat, lon: ultima.lon })
    setPedido((n) => n + 1)
  }, [])

  return { ...dados, definirManual, usarAutomatica }
}
