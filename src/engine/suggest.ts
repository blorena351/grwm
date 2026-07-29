import { meioDiaLocal } from '../lib/datas'
import type { Categoria, CheckIn, DailyWeather, Outfit, Peca } from '../types'

// Motor de sugestão — funções puras, sem I/O. Ver ARCHITECTURE.md.

/** Peso de cada categoria na média ponderada de warmth. */
const PESO_CATEGORIA: Record<Categoria, number> = {
  casaco: 2,
  top: 1,
  tshirt: 1,
  camisa: 1,
  camisola: 1,
  calcas: 1,
  calcoes: 1,
  saia: 1,
  vestido: 1,
  sapatos: 0.5,
  acessorio: 0.5,
}

/** Nº de check-ins recentes considerados na penalização de recência. */
const JANELA_RECENCIA = 3

/** Warmth alvo (1–5) para o dia, a partir da temperatura aparente média. */
export function targetWarmth(w: DailyWeather): number {
  const media = (w.apparentMin + w.apparentMax) / 2
  if (media >= 24) return 1
  if (media >= 18) return 2
  if (media >= 12) return 3
  if (media >= 6) return 4
  return 5
}

/** Média ponderada do warmth das peças. Sem peças → 0. */
export function outfitWarmth(pecas: Peca[]): number {
  let soma = 0
  let pesos = 0
  for (const peca of pecas) {
    const peso = PESO_CATEGORIA[peca.categoria]
    soma += peca.warmth * peso
    pesos += peso
  }
  return pesos === 0 ? 0 : soma / pesos
}

/** Peças do catálogo que compõem um outfit, na ordem de `pecaIds`. */
export function pecasDoOutfit(outfit: Outfit, pecas: Peca[]): Peca[] {
  const porId = new Map(pecas.map((p) => [p.id, p]))
  return outfit.pecaIds
    .map((id) => porId.get(id))
    .filter((p): p is Peca => p !== undefined)
}

/** Check-ins do mais recente para o mais antigo. */
function ordenarHistorico(historico: CheckIn[]): CheckIn[] {
  return [...historico].sort((a, b) => b.date.localeCompare(a.date))
}

function envolveOutfit(checkin: CheckIn, outfitId: number): boolean {
  return checkin.outfitId === outfitId || checkin.sugeridos.includes(outfitId)
}

/**
 * Posição do check-in mais recente que aceitou ou sugeriu este outfit
 * (0 = último check-in). `Infinity` se nunca apareceu — usado no desempate.
 */
function indiceUltimoUso(outfitId: number | undefined, ordenado: CheckIn[]) {
  if (outfitId === undefined) return Infinity
  const i = ordenado.findIndex((c) => envolveOutfit(c, outfitId))
  return i === -1 ? Infinity : i
}

/**
 * Pontua um outfit para um dia.
 * `pecas` é o catálogo completo — as peças do outfit são resolvidas por `pecaIds`.
 */
export function scoreOutfit(
  outfit: Outfit,
  pecas: Peca[],
  w: DailyWeather,
  historico: CheckIn[] = [],
): number {
  const doOutfit = pecasDoOutfit(outfit, pecas)
  let score = 5 - Math.abs(outfitWarmth(doOutfit) - targetWarmth(w))

  if (w.precipProb >= 50) {
    score += doOutfit.some((p) => p.waterproof) ? 1 : -2
  }

  const id = outfit.id
  if (id !== undefined) {
    const recentes = ordenarHistorico(historico).slice(0, JANELA_RECENCIA)
    if (recentes.some((c) => envolveOutfit(c, id))) score -= 1
  }

  return score
}

export interface OutfitSugerido {
  outfit: Outfit
  score: number
  /** Warmth calculado do outfit — útil para explicar a sugestão na UI. */
  warmth: number
}

/**
 * Outfits ordenados por score (desc). Desempate: menos usado recentemente.
 */
export function suggestDaily(
  outfits: Outfit[],
  pecas: Peca[],
  w: DailyWeather,
  historico: CheckIn[] = [],
): OutfitSugerido[] {
  const ordenado = ordenarHistorico(historico)

  return outfits
    .map((outfit) => ({
      outfit,
      score: scoreOutfit(outfit, pecas, w, historico),
      warmth: outfitWarmth(pecasDoOutfit(outfit, pecas)),
      ultimoUso: indiceUltimoUso(outfit.id, ordenado),
    }))
    .sort((a, b) => b.score - a.score || b.ultimoUso - a.ultimoUso)
    .map(({ outfit, score, warmth }) => ({ outfit, score, warmth }))
}

export interface DiaViagem {
  date: string
  outfit: Outfit | null
  score: number
}

export interface PlanoViagem {
  /** Melhor outfit para cada dia com previsão disponível. */
  porDia: DiaViagem[]
  /** Peças a levar na mala — união das peças dos outfits escolhidos, sem duplicados. */
  mala: Peca[]
  /** Outfits distintos usados no plano. */
  outfitsUsados: Outfit[]
  /** Dias da viagem sem previsão disponível (além dos 16 dias da API). */
  diasSemPrevisao: string[]
}

/** Todas as datas YYYY-MM-DD entre `inicio` e `fim`, inclusive. */
export function datasEntre(inicio: string, fim: string): string[] {
  const datas: string[] = []
  const atual = new Date(`${inicio}T00:00:00Z`)
  const ultimo = new Date(`${fim}T00:00:00Z`)
  if (Number.isNaN(atual.getTime()) || Number.isNaN(ultimo.getTime())) return []

  while (atual <= ultimo) {
    datas.push(atual.toISOString().slice(0, 10))
    atual.setUTCDate(atual.getUTCDate() + 1)
  }
  return datas
}

/**
 * Plano de viagem: melhor outfit por dia + lista de mala.
 * Passando `intervalo`, os dias da viagem sem previsão são sinalizados
 * em `diasSemPrevisao` (a API só dá 16 dias).
 *
 * A penalização de recência é **rolante ao longo da viagem**: cada dia é
 * pontuado com o histórico real acrescido das escolhas dos dias anteriores,
 * pelo que um outfit escolhido nos últimos {@link JANELA_RECENCIA} dias da
 * própria viagem sofre o mesmo −1 da regra diária. Com alternativas de score
 * próximo, isto diversifica a mala em vez de repetir o mesmo outfit.
 */
export function suggestTrip(
  dias: DailyWeather[],
  outfits: Outfit[],
  pecas: Peca[],
  historico: CheckIn[] = [],
  intervalo?: { dataInicio: string; dataFim: string },
): PlanoViagem {
  // Escolhas já feitas nesta viagem, no formato de check-in, para alimentarem
  // a janela de recência dos dias seguintes.
  const escolhas: CheckIn[] = []
  const porDia: DiaViagem[] = []

  for (const w of dias) {
    const [melhor] = suggestDaily(outfits, pecas, w, [...historico, ...escolhas])
    porDia.push({
      date: w.date,
      outfit: melhor?.outfit ?? null,
      score: melhor?.score ?? 0,
    })

    const id = melhor?.outfit.id
    if (id !== undefined) {
      // `criadoEm` só existe para o check-in ser um CheckIn completo: estas
      // escolhas nunca saem daqui (não são gravadas). Meio-dia local do dia,
      // como na migração v3.
      escolhas.push({
        date: w.date,
        outfitId: id,
        criadoEm: meioDiaLocal(w.date),
        sugeridos: [],
        weather: w,
      })
    }
  }

  const outfitsUsados: Outfit[] = []
  const mala: Peca[] = []
  const idsOutfits = new Set<number>()
  const idsPecas = new Set<number>()

  for (const dia of porDia) {
    const outfit = dia.outfit
    if (!outfit || outfit.id === undefined) continue
    if (idsOutfits.has(outfit.id)) continue
    idsOutfits.add(outfit.id)
    outfitsUsados.push(outfit)

    for (const peca of pecasDoOutfit(outfit, pecas)) {
      if (peca.id === undefined || idsPecas.has(peca.id)) continue
      idsPecas.add(peca.id)
      mala.push(peca)
    }
  }

  const comPrevisao = new Set(dias.map((d) => d.date))
  const diasSemPrevisao = intervalo
    ? datasEntre(intervalo.dataInicio, intervalo.dataFim).filter(
        (d) => !comPrevisao.has(d),
      )
    : []

  return { porDia, mala, outfitsUsados, diasSemPrevisao }
}
