import { describe, expect, it } from 'vitest'
import type { DailyWeather, Peca } from '../../types'
import { porqueEsteOutfit, sensacaoMedia } from './motivo'

// Sensação média 15° → targetWarmth 3 (ver `targetWarmth`).
const tempo: DailyWeather = {
  date: '2026-07-26',
  tMin: 12,
  tMax: 20,
  apparentMin: 10,
  apparentMax: 20,
  precipProb: 0,
  windMax: 8,
  weatherCode: 0,
}

function peca(over: Partial<Peca> = {}): Peca {
  return {
    foto: new Blob(),
    categoria: 'casaco',
    cor: 'Preto',
    tecido: 'Algodão',
    marca: '',
    tags: [],
    warmth: 3,
    waterproof: false,
    createdAt: new Date(),
    ...over,
  }
}

describe('sensacaoMedia', () => {
  it('é a média das temperaturas aparentes', () => {
    expect(sensacaoMedia(tempo)).toBe(15)
  })
})

describe('porqueEsteOutfit', () => {
  it('diz que está bem ajustado quando o peso encaixa no alvo', () => {
    const texto = porqueEsteOutfit(3, tempo, [peca()])
    expect(texto).toContain('Bem ajustado')
    expect(texto).toContain('alvo 3')
    expect(texto).toContain('15°')
  })

  it('avisa quando o outfit é pesado demais para o alvo', () => {
    expect(porqueEsteOutfit(4.5, tempo, [peca()])).toContain('quente demais')
  })

  it('avisa quando o outfit é leve demais para o alvo', () => {
    expect(porqueEsteOutfit(1.5, tempo, [peca()])).toContain('leve demais')
  })

  it('sinaliza a falta de impermeável com chuva provável', () => {
    const texto = porqueEsteOutfit(3, { ...tempo, precipProb: 70 }, [peca()])
    expect(texto).toContain('70%')
    expect(texto).toContain('nada impermeável')
  })

  it('reconhece o impermeável do conjunto com chuva provável', () => {
    const texto = porqueEsteOutfit(3, { ...tempo, precipProb: 70 }, [
      peca({ waterproof: true }),
    ])
    expect(texto).toContain('peça impermeável')
  })

  it('menciona o vento quando não há chuva a assinalar', () => {
    const texto = porqueEsteOutfit(3, { ...tempo, windMax: 42 }, [peca()])
    expect(texto).toContain('42 km/h')
  })

  it('dá prioridade à chuva sobre o vento', () => {
    const texto = porqueEsteOutfit(3, { ...tempo, precipProb: 80, windMax: 42 }, [
      peca(),
    ])
    expect(texto).toContain('80%')
    expect(texto).not.toContain('km/h')
  })

  it('fica só com o ajuste quando o dia é calmo e seco', () => {
    const texto = porqueEsteOutfit(3, tempo, [peca()])
    expect(texto).not.toContain('chuva')
    expect(texto).not.toContain('km/h')
  })
})
