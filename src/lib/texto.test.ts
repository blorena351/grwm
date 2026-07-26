import { describe, expect, it } from 'vitest'
import { normalizar } from './texto'

describe('normalizar', () => {
  it('tira acentos e maiúsculas', () => {
    expect(normalizar('Algodão')).toBe('algodao')
    expect(normalizar('LÃ')).toBe('la')
  })

  it('tira espaços nas pontas', () => {
    expect(normalizar('  Café  ')).toBe('cafe')
  })

  it('não mexe em texto já normalizado', () => {
    expect(normalizar('algodao')).toBe('algodao')
    expect(normalizar('')).toBe('')
  })
})
