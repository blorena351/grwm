import { describe, expect, it } from 'vitest'
import { dataLonga, horaCurta } from './datas'

describe('dataLonga', () => {
  it('devolve a data escrita com a inicial em maiúscula', () => {
    expect(dataLonga('2026-07-26')).toMatch(/^[A-ZÁÉÍÓÚ]/)
  })

  it('devolve o próprio valor quando a data é inválida', () => {
    expect(dataLonga('nao-e-data')).toBe('nao-e-data')
  })
})

describe('horaCurta', () => {
  it('escreve a hora com dois dígitos', () => {
    expect(horaCurta(new Date(2026, 6, 26, 8, 5))).toBe('08:05')
  })

  it('não inventa hora quando o check-in não tem instante', () => {
    expect(horaCurta(undefined)).toBeNull()
    expect(horaCurta(new Date('nao-e-data'))).toBeNull()
  })
})
