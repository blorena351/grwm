import { describe, expect, it } from 'vitest'
import type { DailyWeather } from '../../types'
import { amplitudeMedia, resumoDaPrevisao, temperaturaMedia } from './resumo'

/** Dia de previsão com valores neutros, sobreponíveis por teste. */
function dia(over: Partial<DailyWeather> = {}): DailyWeather {
  return {
    date: '2026-08-01',
    tMin: 15,
    tMax: 20,
    apparentMin: 15,
    apparentMax: 20,
    precipProb: 0,
    windMax: 10,
    weatherCode: 0,
    ...over,
  }
}

describe('temperaturaMedia', () => {
  it('faz a média das médias diárias', () => {
    expect(
      temperaturaMedia([dia({ tMin: 10, tMax: 20 }), dia({ tMin: 20, tMax: 30 })]),
    ).toBe(20)
  })

  it('devolve 0 sem dias', () => {
    expect(temperaturaMedia([])).toBe(0)
  })
})

describe('amplitudeMedia', () => {
  it('faz a média de tMax − tMin', () => {
    expect(
      amplitudeMedia([dia({ tMin: 10, tMax: 20 }), dia({ tMin: 10, tMax: 30 })]),
    ).toBe(15)
  })
})

describe('resumoDaPrevisao', () => {
  it('devolve vazio sem previsão', () => {
    expect(resumoDaPrevisao([])).toBe('')
  })

  it('avisa da chuva quando algum dia chega aos 50%', () => {
    const texto = resumoDaPrevisao([dia(), dia({ precipProb: 50 })])
    expect(texto).toContain('impermeável')
  })

  it('ignora chuva abaixo do limite', () => {
    expect(resumoDaPrevisao([dia({ precipProb: 49 })])).not.toContain(
      'impermeável',
    )
  })

  it('sinaliza calor a partir de 22° de média', () => {
    expect(resumoDaPrevisao([dia({ tMin: 20, tMax: 24 })])).toContain(
      'roupa leve',
    )
  })

  it('sinaliza frio até 8° de média', () => {
    expect(resumoDaPrevisao([dia({ tMin: 4, tMax: 12 })])).toContain('casaco')
  })

  it('sugere camadas quando a amplitude média passa dos 8°', () => {
    expect(resumoDaPrevisao([dia({ tMin: 10, tMax: 19 })])).toContain('camadas')
  })

  it('nunca passa de duas frases', () => {
    // Chuva + frio + amplitude: três regras activas, só as duas primeiras saem.
    const texto = resumoDaPrevisao([
      dia({ tMin: 0, tMax: 12, precipProb: 90 }),
    ])
    expect(texto).toBe('Conta com chuva — leva impermeável. Frio — leva casaco quente.')
  })

  it('tem frase neutra quando nenhuma regra dispara', () => {
    expect(resumoDaPrevisao([dia({ tMin: 14, tMax: 18 })])).toBe(
      'Tempo estável — o essencial chega.',
    )
  })
})
