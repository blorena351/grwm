import { describe, expect, it } from 'vitest'
import type { Peca } from '../../types'
import { tagsDisponiveis, temAlgumaTag } from './filtros'

function peca(campos: Partial<Peca> = {}): Peca {
  return {
    foto: new Blob(),
    categoria: 'camisa',
    cor: 'Azul',
    tecido: 'algodão',
    marca: 'Uniqlo',
    tags: [],
    warmth: 2,
    waterproof: false,
    createdAt: new Date(),
    ...campos,
  }
}

describe('temAlgumaTag', () => {
  it('sem tags escolhidas, passa tudo', () => {
    expect(temAlgumaTag(peca({ tags: [] }), [])).toBe(true)
  })

  it('basta uma tag em comum', () => {
    const p = peca({ tags: ['Casual', 'Trabalho'] })
    expect(temAlgumaTag(p, ['Trabalho'])).toBe(true)
    expect(temAlgumaTag(p, ['Noite', 'Casual'])).toBe(true)
    expect(temAlgumaTag(p, ['Noite'])).toBe(false)
  })
})

describe('tagsDisponiveis', () => {
  it('junta sugeridas e usadas, sem repetir', () => {
    const pecas = [peca({ tags: ['Casual', 'Praia'] }), peca({ tags: ['Praia'] })]
    expect(tagsDisponiveis(pecas, ['Casual', 'Formal'])).toEqual([
      'Casual',
      'Formal',
      'Praia',
    ])
  })
})
