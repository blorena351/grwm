import { describe, expect, it } from 'vitest'
import type { CategoriaCustom, Peca } from '../../types'
import { correspondeBusca, tagsDisponiveis, temAlgumaTag } from './filtros'

function peca(campos: Partial<Peca> = {}): Peca {
  return {
    foto: new Blob(),
    categoria: 'camisa',
    tecido: 'algodão',
    marca: 'Uniqlo',
    tags: [],
    warmth: 2,
    waterproof: false,
    createdAt: new Date(),
    ...campos,
  }
}

const polo: CategoriaCustom = {
  id: 1,
  nome: 'Pólo',
  base: 'tshirt',
  createdAt: new Date(),
}

describe('correspondeBusca', () => {
  const dele = peca({ categoria: 'tshirt', categoriaId: 1, nome: 'Riscas' })

  it('termo vazio passa tudo', () => {
    expect(correspondeBusca(dele, '', [polo])).toBe(true)
  })

  it('continua a encontrar por nome, marca e tecido', () => {
    expect(correspondeBusca(dele, 'riscas', [polo])).toBe(true)
    expect(correspondeBusca(dele, 'uniqlo', [polo])).toBe(true)
    expect(correspondeBusca(dele, 'algodao', [polo])).toBe(true)
  })

  it('encontra pelo nome da categoria do utilizador, sem acentos', () => {
    expect(correspondeBusca(dele, 'polo', [polo])).toBe(true)
  })

  it('sem categoria do utilizador, procura pelo rótulo da base', () => {
    expect(correspondeBusca(peca({ categoria: 'calcas' }), 'calcas', [])).toBe(
      true,
    )
  })

  it('uma peça com categoria órfã procura-se pela base, não pelo nome que já não existe', () => {
    const orfa = peca({ categoria: 'tshirt', categoriaId: 99 })
    expect(correspondeBusca(orfa, 'polo', [polo])).toBe(false)
    expect(correspondeBusca(orfa, 't-shirt', [polo])).toBe(true)
  })

  it('não inventa correspondências', () => {
    expect(correspondeBusca(dele, 'gabardina', [polo])).toBe(false)
  })
})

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
