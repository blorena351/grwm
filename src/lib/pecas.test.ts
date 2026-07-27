import { describe, expect, it } from 'vitest'
import type { Peca } from '../types'
import { correspondePeca } from './pecas'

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
