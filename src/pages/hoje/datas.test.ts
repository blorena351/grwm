import { describe, expect, it } from 'vitest'
import { dataLonga } from './datas'

describe('dataLonga', () => {
  it('devolve a data escrita com a inicial em maiúscula', () => {
    expect(dataLonga('2026-07-26')).toMatch(/^[A-ZÁÉÍÓÚ]/)
  })

  it('devolve o próprio valor quando a data é inválida', () => {
    expect(dataLonga('nao-e-data')).toBe('nao-e-data')
  })
})
