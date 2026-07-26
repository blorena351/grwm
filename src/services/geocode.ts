import type { Destino } from '../types'

const BASE = 'https://geocoding-api.open-meteo.com/v1/search'

interface GeocodeResponse {
  results?: {
    name: string
    latitude: number
    longitude: number
    country?: string
    admin1?: string
  }[]
}

/** Pesquisa destinos por nome (até 5 resultados, em português). */
export async function searchPlaces(q: string): Promise<Destino[]> {
  const nome = q.trim()
  if (!nome) return []

  const params = new URLSearchParams({
    name: nome,
    language: 'pt',
    count: '5',
    format: 'json',
  })

  const res = await fetch(`${BASE}?${params}`)
  if (!res.ok) throw new Error(`Falha na pesquisa de locais (${res.status})`)

  const { results } = (await res.json()) as GeocodeResponse
  return (results ?? []).map((r) => ({
    nome: r.admin1 ? `${r.name}, ${r.admin1}` : r.name,
    lat: r.latitude,
    lon: r.longitude,
    pais: r.country ?? '',
  }))
}
