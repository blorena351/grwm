import { describe, expect, it } from 'vitest'
import {
  datasEntre,
  outfitWarmth,
  scoreOutfit,
  suggestDaily,
  suggestTrip,
  targetWarmth,
} from './suggest'
import type {
  Categoria,
  CheckIn,
  DailyWeather,
  Outfit,
  Peca,
  Warmth,
} from '../types'

// --- fixtures ---------------------------------------------------------------

function peca(
  id: number,
  categoria: Categoria,
  warmth: Warmth,
  waterproof = false,
): Peca {
  return {
    id,
    foto: new Blob(),
    categoria,
    cor: 'preto',
    tecido: 'algodão',
    marca: 'x',
    tags: [],
    warmth,
    waterproof,
    createdAt: new Date(0),
  }
}

function outfit(id: number, pecaIds: number[]): Outfit {
  return {
    id,
    foto: new Blob(),
    nome: `outfit ${id}`,
    pecaIds,
    favorito: false,
    ocasioes: [],
    createdAt: new Date(0),
  }
}

function weather(over: Partial<DailyWeather> = {}): DailyWeather {
  return {
    date: '2026-07-26',
    tMin: 12,
    tMax: 12,
    apparentMin: 12,
    apparentMax: 12,
    precipProb: 0,
    windMax: 5,
    weatherCode: 0,
    ...over,
  }
}

/** Meteorologia com uma temperatura aparente média exacta. */
const comMedia = (media: number, over: Partial<DailyWeather> = {}) =>
  weather({ apparentMin: media, apparentMax: media, ...over })

function checkin(date: string, outfitId: number | null, sugeridos: number[] = []): CheckIn {
  return { date, outfitId, sugeridos, criadoEm: new Date(`${date}T12:00:00`), weather: weather({ date }) }
}

// Catálogo: 1 camisola w3, 2 calças w3, 3 casaco w5, 4 sapatos w1,
// 5 calças w3 impermeáveis.
const CATALOGO: Peca[] = [
  peca(1, 'camisola', 3),
  peca(2, 'calcas', 3),
  peca(3, 'casaco', 5),
  peca(4, 'sapatos', 1),
  peca(5, 'calcas', 3, true),
]

/** outfitWarmth = (3 + 3) / 2 = 3 — alinhado com targetWarmth 3. */
const OUTFIT_NEUTRO = outfit(10, [1, 2])

// --- targetWarmth -----------------------------------------------------------

describe('targetWarmth', () => {
  it('devolve 1 a partir de 24° (inclusive)', () => {
    expect(targetWarmth(comMedia(30))).toBe(1)
    expect(targetWarmth(comMedia(24))).toBe(1)
  })

  it('devolve 2 entre 18° (inclusive) e 24°', () => {
    expect(targetWarmth(comMedia(23.9))).toBe(2)
    expect(targetWarmth(comMedia(21))).toBe(2)
    expect(targetWarmth(comMedia(18))).toBe(2)
  })

  it('devolve 3 entre 12° (inclusive) e 18°', () => {
    expect(targetWarmth(comMedia(17.9))).toBe(3)
    expect(targetWarmth(comMedia(12))).toBe(3)
  })

  it('devolve 4 entre 6° (inclusive) e 12°', () => {
    expect(targetWarmth(comMedia(11.9))).toBe(4)
    expect(targetWarmth(comMedia(6))).toBe(4)
  })

  it('devolve 5 abaixo de 6°', () => {
    expect(targetWarmth(comMedia(5.9))).toBe(5)
    expect(targetWarmth(comMedia(-8))).toBe(5)
  })

  it('usa a média de apparentMin/apparentMax, não tMin/tMax', () => {
    // média aparente 20 → escalão 2, apesar de tMin/tMax sugerirem frio
    const w = weather({ tMin: 0, tMax: 2, apparentMin: 16, apparentMax: 24 })
    expect(targetWarmth(w)).toBe(2)
  })
})

// --- outfitWarmth -----------------------------------------------------------

describe('outfitWarmth', () => {
  it('devolve 0 sem peças', () => {
    expect(outfitWarmth([])).toBe(0)
  })

  it('pondera casaco ×2, base ×1 e sapatos/acessório ×0.5', () => {
    const pecas = [peca(1, 'casaco', 5), peca(2, 'calcas', 3), peca(3, 'sapatos', 1)]
    // (5×2 + 3×1 + 1×0.5) / (2 + 1 + 0.5) = 13.5 / 3.5
    expect(outfitWarmth(pecas)).toBeCloseTo(13.5 / 3.5, 10)
  })

  it('trata acessório com o mesmo peso dos sapatos', () => {
    const comSapatos = outfitWarmth([peca(1, 'camisola', 5), peca(2, 'sapatos', 1)])
    const comAcessorio = outfitWarmth([peca(1, 'camisola', 5), peca(2, 'acessorio', 1)])
    expect(comAcessorio).toBe(comSapatos)
  })

  it('é a média simples quando todas as peças têm peso 1', () => {
    expect(outfitWarmth([peca(1, 'camisa', 2), peca(2, 'saia', 4)])).toBe(3)
  })

  it('trata t-shirt com o mesmo peso do top', () => {
    const comTop = outfitWarmth([peca(1, 'top', 1), peca(2, 'calcas', 3)])
    const comTshirt = outfitWarmth([peca(1, 'tshirt', 1), peca(2, 'calcas', 3)])
    expect(comTshirt).toBe(comTop)
  })

  it('ignora peças que não estão no catálogo ao pontuar', () => {
    // pecaIds 1 e 99: só a 1 existe → warmth = 3
    const score = scoreOutfit(outfit(20, [1, 99]), CATALOGO, comMedia(12))
    expect(score).toBe(5)
  })
})

// --- scoreOutfit ------------------------------------------------------------

describe('scoreOutfit', () => {
  it('base é 5 menos a distância ao warmth alvo', () => {
    // alvo 3, outfit 3 → 5
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(12))).toBe(5)
    // alvo 5 (média 2), outfit 3 → 5 − 2 = 3
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(2))).toBe(3)
  })

  it('penaliza −2 com chuva provável e sem peça impermeável', () => {
    const w = comMedia(12, { precipProb: 50 })
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, w)).toBe(3)
  })

  it('bonifica +1 com chuva provável e peça impermeável', () => {
    // outfit 11 = camisola w3 + calças w3 impermeáveis → warmth 3
    const impermeavel = outfit(11, [1, 5])
    const w = comMedia(12, { precipProb: 50 })
    expect(scoreOutfit(impermeavel, CATALOGO, w)).toBe(6)
  })

  it('não aplica regra de chuva abaixo de 50% de probabilidade', () => {
    const w = comMedia(12, { precipProb: 49 })
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, w)).toBe(5)
    expect(scoreOutfit(outfit(11, [1, 5]), CATALOGO, w)).toBe(5)
  })

  it('penaliza −1 outfit aceite num dos últimos 3 check-ins', () => {
    const historico = [
      checkin('2026-07-25', 10),
      checkin('2026-07-24', null),
      checkin('2026-07-23', null),
    ]
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(12), historico)).toBe(4)
  })

  it('penaliza −1 outfit apenas sugerido num dos últimos 3 check-ins', () => {
    const historico = [checkin('2026-07-23', null, [10])]
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(12), historico)).toBe(4)
  })

  it('não penaliza uso anterior aos últimos 3 check-ins', () => {
    const historico = [
      checkin('2026-07-25', null),
      checkin('2026-07-24', null),
      checkin('2026-07-23', null),
      checkin('2026-07-22', 10), // 4.º mais recente → fora da janela
    ]
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(12), historico)).toBe(5)
  })

  it('a janela de recência é pela data, não pela ordem do array', () => {
    const historico = [
      checkin('2026-07-22', 10), // mais antigo, mas primeiro no array
      checkin('2026-07-25', null),
      checkin('2026-07-24', null),
      checkin('2026-07-23', null),
    ]
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, comMedia(12), historico)).toBe(5)
  })

  it('acumula penalização de chuva e de recência', () => {
    const w = comMedia(12, { precipProb: 80 })
    const historico = [checkin('2026-07-25', 10)]
    // 5 − 2 (chuva) − 1 (recência) = 2
    expect(scoreOutfit(OUTFIT_NEUTRO, CATALOGO, w, historico)).toBe(2)
  })
})

// --- suggestDaily -----------------------------------------------------------

describe('suggestDaily', () => {
  it('ordena por score descendente', () => {
    const perfeito = outfit(10, [1, 2]) // warmth 3 → score 5
    const quente = outfit(11, [3]) // casaco w5 → warmth 5 → score 3
    const usado = outfit(12, [1, 2]) // warmth 3, usado ontem → score 4
    const historico = [checkin('2026-07-25', 12)]

    const r = suggestDaily([quente, usado, perfeito], CATALOGO, comMedia(12), historico)

    expect(r.map((s) => s.outfit.id)).toEqual([10, 12, 11])
    expect(r.map((s) => s.score)).toEqual([5, 4, 3])
  })

  it('desempata pelo outfit menos usado recentemente', () => {
    const a = outfit(10, [1, 2])
    const b = outfit(11, [1, 2]) // mesmo score que a
    // nenhum está nos últimos 3 check-ins (sem penalização), mas b é mais recente
    const historico = [
      checkin('2026-07-25', null),
      checkin('2026-07-24', null),
      checkin('2026-07-23', null),
      checkin('2026-07-22', 11), // b
      checkin('2026-07-21', 10), // a (mais antigo)
    ]

    const r = suggestDaily([b, a], CATALOGO, comMedia(12), historico)
    expect(r.map((s) => s.score)).toEqual([5, 5])
    expect(r.map((s) => s.outfit.id)).toEqual([10, 11])
  })

  it('coloca outfits nunca usados à frente de outfits já usados com o mesmo score', () => {
    const usadoHaMuito = outfit(10, [1, 2])
    const nunca = outfit(11, [1, 2])
    const historico = [
      checkin('2026-07-25', null),
      checkin('2026-07-24', null),
      checkin('2026-07-23', null),
      checkin('2026-07-22', 10),
    ]

    const r = suggestDaily([usadoHaMuito, nunca], CATALOGO, comMedia(12), historico)
    expect(r.map((s) => s.outfit.id)).toEqual([11, 10])
  })

  it('expõe o warmth calculado de cada outfit', () => {
    const r = suggestDaily([OUTFIT_NEUTRO], CATALOGO, comMedia(12))
    expect(r[0].warmth).toBe(3)
  })

  it('devolve lista vazia sem outfits', () => {
    expect(suggestDaily([], CATALOGO, comMedia(12))).toEqual([])
  })
})

// --- datasEntre -------------------------------------------------------------

describe('datasEntre', () => {
  it('inclui as datas limite', () => {
    expect(datasEntre('2026-07-26', '2026-07-29')).toEqual([
      '2026-07-26',
      '2026-07-27',
      '2026-07-28',
      '2026-07-29',
    ])
  })

  it('atravessa mudança de mês', () => {
    expect(datasEntre('2026-07-31', '2026-08-01')).toEqual([
      '2026-07-31',
      '2026-08-01',
    ])
  })

  it('devolve um único dia quando início e fim coincidem', () => {
    expect(datasEntre('2026-07-26', '2026-07-26')).toEqual(['2026-07-26'])
  })
})

// --- suggestTrip ------------------------------------------------------------

describe('suggestTrip', () => {
  const leve = outfit(10, [1, 2]) // camisola w3 + calças w3 → warmth 3
  const quente = outfit(11, [3, 2]) // casaco w5 + calças w3 → warmth 13/3 ≈ 4.33
  const outfits = [leve, quente]

  it('escolhe o melhor outfit para cada dia', () => {
    const dias = [
      comMedia(12, { date: '2026-07-26' }), // alvo 3 → leve
      comMedia(2, { date: '2026-07-27' }), // alvo 5 → quente
    ]

    const plano = suggestTrip(dias, outfits, CATALOGO)

    expect(plano.porDia.map((d) => d.date)).toEqual(['2026-07-26', '2026-07-27'])
    expect(plano.porDia.map((d) => d.outfit?.id)).toEqual([10, 11])
  })

  it('constrói a mala com a união das peças, sem duplicados', () => {
    const dias = [
      comMedia(12, { date: '2026-07-26' }),
      comMedia(2, { date: '2026-07-27' }),
    ]

    const plano = suggestTrip(dias, outfits, CATALOGO)

    // peça 2 (calças) é partilhada pelos dois outfits → aparece uma só vez
    expect(plano.mala.map((p) => p.id)).toEqual([1, 2, 3])
    expect(plano.outfitsUsados.map((o) => o.id)).toEqual([10, 11])
  })

  it('não sinaliza dias em falta sem intervalo de viagem', () => {
    const plano = suggestTrip([comMedia(12)], outfits, CATALOGO)
    expect(plano.diasSemPrevisao).toEqual([])
  })

  it('sinaliza os dias da viagem que ficam fora do alcance da previsão', () => {
    // viagem de 5 dias, previsão só para os 2 primeiros
    const dias = [
      comMedia(12, { date: '2026-07-26' }),
      comMedia(12, { date: '2026-07-27' }),
    ]

    const plano = suggestTrip(dias, outfits, CATALOGO, [], {
      dataInicio: '2026-07-26',
      dataFim: '2026-07-30',
    })

    expect(plano.porDia).toHaveLength(2)
    expect(plano.diasSemPrevisao).toEqual([
      '2026-07-28',
      '2026-07-29',
      '2026-07-30',
    ])
    // a mala continua a ser construída a partir dos dias com previsão
    expect(plano.mala.map((p) => p.id)).toEqual([1, 2])
  })

  it('respeita o histórico na escolha de cada dia', () => {
    const dias = [comMedia(12, { date: '2026-07-26' })]
    // `leve` foi usado ontem → 4; `quente` mantém 5 − 1.33 ≈ 3.67 → leve ainda ganha
    const historico = [checkin('2026-07-25', 10)]
    const plano = suggestTrip(dias, outfits, CATALOGO, historico)
    expect(plano.porDia[0].outfit?.id).toBe(10)
    expect(plano.porDia[0].score).toBe(4)
  })

  it('devolve dias sem outfit quando o catálogo está vazio', () => {
    const plano = suggestTrip([comMedia(12, { date: '2026-07-26' })], [], [])
    expect(plano.porDia).toEqual([
      { date: '2026-07-26', outfit: null, score: 0 },
    ])
    expect(plano.mala).toEqual([])
  })

  // --- recência rolante ao longo da viagem ---------------------------------

  describe('recência rolante', () => {
    // Três outfits equivalentes (camisola w3 + calças w3 → warmth 3),
    // todos com score base 5 num dia de alvo 3.
    const equivalentes = [outfit(10, [1, 2]), outfit(11, [1, 2]), outfit(12, [1, 2])]
    const estavel = (dias: number) =>
      datasEntre('2026-07-26', `2026-07-${25 + dias}`).map((date) =>
        comMedia(12, { date }),
      )

    it('varia os outfits em tempo estável quando há alternativas equivalentes', () => {
      const plano = suggestTrip(estavel(3), equivalentes, CATALOGO)

      const ids = plano.porDia.map((d) => d.outfit?.id)
      expect(new Set(ids).size).toBe(3)
      expect(plano.outfitsUsados).toHaveLength(3)
    })

    it('recicla os outfits depois de esgotar a janela de recência', () => {
      // 6 dias, 3 outfits → ciclo de 3
      const ids = suggestTrip(estavel(6), equivalentes, CATALOGO).porDia.map(
        (d) => d.outfit?.id,
      )
      expect(ids.slice(3)).toEqual(ids.slice(0, 3))
    })

    it('mantém o mesmo outfit todos os dias quando o catálogo só tem um', () => {
      const plano = suggestTrip(estavel(5), [OUTFIT_NEUTRO], CATALOGO)

      expect(plano.porDia.map((d) => d.outfit?.id)).toEqual([10, 10, 10, 10, 10])
      expect(plano.outfitsUsados.map((o) => o.id)).toEqual([10])
      expect(plano.mala.map((p) => p.id)).toEqual([1, 2])
      // primeiro dia sem penalização; seguintes com a penalização de recência
      expect(plano.porDia.map((d) => d.score)).toEqual([5, 4, 4, 4, 4])
    })

    it('não deixa a recência rolante sobrepor-se a um outfit muito melhor para o dia', () => {
      // dia 1 ameno (alvo 3) e dia 2 frio (alvo 5): o `quente` ganha o dia 2
      // pelo warmth, não por rotação
      const dias = [
        comMedia(12, { date: '2026-07-26' }),
        comMedia(2, { date: '2026-07-27' }),
      ]
      const plano = suggestTrip(dias, [leve, quente], CATALOGO)
      expect(plano.porDia.map((d) => d.outfit?.id)).toEqual([10, 11])
    })
  })
})
