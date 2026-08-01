import { describe, expect, it } from 'vitest'
import type { Peca } from '../types'
import { correspondePeca } from './pecas'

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

describe('correspondePeca', () => {
  it('sem termo, corresponde a tudo', () => {
    expect(correspondePeca(peca(), '')).toBe(true)
  })

  it('procura em nome, marca e tecido', () => {
    const p = peca({ nome: 'Camisa Marfim' })
    expect(correspondePeca(p, 'marfim')).toBe(true)
    expect(correspondePeca(p, 'uniqlo')).toBe(true)
    expect(correspondePeca(p, 'algodao')).toBe(true)
  })

  it('é insensível a acentos nos dois lados', () => {
    expect(correspondePeca(peca({ marca: 'Café Society' }), 'cafe')).toBe(true)
    expect(correspondePeca(peca({ tecido: 'algodao' }), 'algodão')).toBe(false)
  })

  it('não inventa correspondências', () => {
    expect(correspondePeca(peca(), 'ganga')).toBe(false)
  })

  it('lida com peças sem nome', () => {
    expect(correspondePeca(peca({ nome: undefined }), 'uniqlo')).toBe(true)
  })
})
