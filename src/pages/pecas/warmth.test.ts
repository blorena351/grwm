import { describe, expect, it } from 'vitest'
import { warmthSugerido } from './warmth'

describe('warmthSugerido', () => {
  it('parte da base da categoria', () => {
    expect(warmthSugerido('casaco', 'algodão')).toBe(4)
    expect(warmthSugerido('camisola', 'algodão')).toBe(3)
    expect(warmthSugerido('calcas', 'sarja')).toBe(2)
    expect(warmthSugerido('top', 'algodão')).toBe(1)
    expect(warmthSugerido('tshirt', 'algodão')).toBe(1)
  })

  it('soma 1 a tecidos de lã ou flanela', () => {
    expect(warmthSugerido('camisola', 'lã merino')).toBe(4)
    expect(warmthSugerido('camisa', 'Flanela')).toBe(3)
    expect(warmthSugerido('top', '100% lãs')).toBe(2)
  })

  it('fica dentro de 1–5', () => {
    expect(warmthSugerido('casaco', 'lã')).toBe(5)
  })

  it('não confunde "lã" com palavras que a contenham', () => {
    expect(warmthSugerido('calcas', 'elastano')).toBe(2)
    expect(warmthSugerido('top', 'lyocell')).toBe(1)
  })
})
