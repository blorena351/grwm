import { describe, expect, it } from 'vitest'
import type { Peca } from '../../types'
import { correspondePeca, tagsDisponiveis, temAlgumaTag } from './filtros'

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

describe('correspondePeca', () => {
  it('sem termo, corresponde a tudo', () => {
    expect(correspondePeca(peca(), '')).toBe(true)
  })

  it('procura em nome, cor, marca e tecido', () => {
    const p = peca({ nome: 'Camisa Marfim' })
    expect(correspondePeca(p, 'marfim')).toBe(true)
    expect(correspondePeca(p, 'azul')).toBe(true)
    expect(correspondePeca(p, 'uniqlo')).toBe(true)
    expect(correspondePeca(p, 'algodao')).toBe(true)
  })

  it('é insensível a acentos nos dois lados', () => {
    expect(correspondePeca(peca({ cor: 'Castanho-Café' }), 'cafe')).toBe(true)
    expect(correspondePeca(peca({ tecido: 'algodao' }), 'algodão')).toBe(false)
  })

  it('não inventa correspondências', () => {
    expect(correspondePeca(peca(), 'ganga')).toBe(false)
  })

  it('lida com peças sem nome', () => {
    expect(correspondePeca(peca({ nome: undefined }), 'azul')).toBe(true)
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
