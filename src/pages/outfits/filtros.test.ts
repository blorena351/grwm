import { describe, expect, it } from 'vitest'
import type { Outfit, Peca } from '../../types'
import {
  correspondeOutfit,
  nomeDaPeca,
  ordenarOutfits,
  tagsDoOutfit,
} from './filtros'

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

function outfit(campos: Partial<Outfit> = {}): Outfit {
  return {
    foto: new Blob(),
    nome: 'Sábado à tarde',
    pecaIds: [],
    favorito: false,
    createdAt: new Date('2026-01-01'),
    ...campos,
  }
}

describe('nomeDaPeca', () => {
  it('usa a categoria quando não há nome', () => {
    expect(nomeDaPeca(peca({ nome: undefined }))).toBe('Camisa')
    expect(nomeDaPeca(peca({ nome: '  ' }))).toBe('Camisa')
    expect(nomeDaPeca(peca({ nome: 'Camisa Marfim' }))).toBe('Camisa Marfim')
  })
})

describe('correspondeOutfit', () => {
  it('sem termo, corresponde a tudo', () => {
    expect(correspondeOutfit(outfit(), [], '')).toBe(true)
  })

  it('procura no nome do outfit, sem acentos', () => {
    expect(correspondeOutfit(outfit(), [], 'sabado')).toBe(true)
  })

  it('procura nos nomes das peças', () => {
    const pecas = [peca({ nome: 'Blusa de Seda Marfim' }), peca()]
    expect(correspondeOutfit(outfit(), pecas, 'marfim')).toBe(true)
    expect(correspondeOutfit(outfit(), pecas, 'camisa')).toBe(true)
    expect(correspondeOutfit(outfit(), pecas, 'botas')).toBe(false)
  })
})

describe('tagsDoOutfit', () => {
  it('une as tags das peças sem repetir', () => {
    const pecas = [
      peca({ tags: ['Casual', 'Trabalho'] }),
      peca({ tags: ['Casual'] }),
      peca({ tags: [] }),
    ]
    expect(tagsDoOutfit(pecas)).toEqual(['Casual', 'Trabalho'])
  })
})

describe('ordenarOutfits', () => {
  it('põe favoritos primeiro e depois os mais recentes', () => {
    const antigo = outfit({ nome: 'antigo', createdAt: new Date('2026-01-01') })
    const recente = outfit({ nome: 'recente', createdAt: new Date('2026-03-01') })
    const favAntigo = outfit({
      nome: 'fav antigo',
      favorito: true,
      createdAt: new Date('2025-01-01'),
    })

    expect(ordenarOutfits([antigo, recente, favAntigo]).map((o) => o.nome)).toEqual(
      ['fav antigo', 'recente', 'antigo'],
    )
  })

  it('não muta a lista original', () => {
    const lista = [outfit({ nome: 'a' }), outfit({ nome: 'b', favorito: true })]
    ordenarOutfits(lista)
    expect(lista.map((o) => o.nome)).toEqual(['a', 'b'])
  })
})
