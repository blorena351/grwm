import { describe, expect, it } from 'vitest'
import type { CheckIn, DailyWeather, Outfit } from '../../types'
import { outfitsComPeca, vezesVestida } from './usos'

const TEMPO: DailyWeather = {
  date: '2026-07-26',
  tMin: 14,
  tMax: 24,
  apparentMin: 13,
  apparentMax: 25,
  precipProb: 10,
  windMax: 12,
  weatherCode: 0,
}

function outfit(id: number, pecaIds: number[]): Outfit {
  return {
    id,
    foto: new Blob(),
    nome: `Outfit ${id}`,
    pecaIds,
    favorito: false,
    ocasioes: [],
    createdAt: new Date(),
  }
}

function checkin(outfitId: number | null): CheckIn {
  return {
    date: '2026-07-26',
    outfitId,
    criadoEm: new Date(),
    sugeridos: [],
    weather: TEMPO,
  }
}

describe('outfitsComPeca', () => {
  it('devolve só os outfits que incluem a peça, pela ordem recebida', () => {
    const outfits = [outfit(1, [10, 20]), outfit(2, [30]), outfit(3, [20, 40])]
    expect(outfitsComPeca(outfits, 20).map((o) => o.id)).toEqual([1, 3])
  })

  it('peça em nenhum outfit devolve lista vazia', () => {
    expect(outfitsComPeca([outfit(1, [10])], 99)).toEqual([])
  })

  it('lista de outfits vazia devolve lista vazia', () => {
    expect(outfitsComPeca([], 10)).toEqual([])
  })
})

describe('vezesVestida', () => {
  const outfits = [outfit(1, [10, 20]), outfit(2, [30]), outfit(3, [20])]

  it('conta os check-ins dos outfits que incluem a peça', () => {
    const checkins = [checkin(1), checkin(2), checkin(3), checkin(1)]
    expect(vezesVestida(checkins, outfits, 20)).toBe(3)
    expect(vezesVestida(checkins, outfits, 30)).toBe(1)
  })

  it('peça que nunca foi vestida conta zero', () => {
    expect(vezesVestida([checkin(2)], outfits, 20)).toBe(0)
    expect(vezesVestida([], outfits, 20)).toBe(0)
  })

  it('ignora check-ins sem outfit e de outfits já apagados', () => {
    const checkins = [checkin(null), checkin(404), checkin(1)]
    expect(vezesVestida(checkins, outfits, 20)).toBe(1)
  })

  it('ignora outfits sem id — não há check-in que lhes possa apontar', () => {
    const semId: Outfit = { ...outfit(1, [20]), id: undefined }
    expect(vezesVestida([checkin(1)], [semId], 20)).toBe(0)
  })
})
