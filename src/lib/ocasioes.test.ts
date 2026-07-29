import { describe, expect, it } from 'vitest'
import {
  descreverOcasioes,
  outfitsParaOcasiao,
  serveParaOcasiao,
} from './ocasioes'
import { OCASIOES } from '../types'
import type { Ocasiao, Outfit } from '../types'

const outfit = (nome: string, ocasioes: Ocasiao[]): Outfit => ({
  id: undefined,
  foto: new Blob(['x']),
  nome,
  pecaIds: [],
  favorito: false,
  ocasioes,
  createdAt: new Date('2026-07-20'),
})

describe('serveParaOcasiao', () => {
  it('um outfit sem ocasiões marcadas serve para todas', () => {
    const qualquer = outfit('pré-v3', [])
    expect(OCASIOES.every((o) => serveParaOcasiao(qualquer, o))).toBe(true)
  })

  it('um outfit marcado só serve para as suas', () => {
    const treino = outfit('treino', ['desporto'])
    expect(serveParaOcasiao(treino, 'desporto')).toBe(true)
    expect(serveParaOcasiao(treino, 'formal')).toBe(false)
  })

  it('aguenta um outfit vindo da base sem o campo (migração a meio)', () => {
    const { ocasioes: _fora, ...semCampo } = outfit('antigo', [])
    expect(serveParaOcasiao(semCampo as Outfit, 'evento')).toBe(true)
  })
})

describe('outfitsParaOcasiao', () => {
  const vazio = outfit('serve para tudo', [])
  const treino = outfit('treino', ['desporto'])
  const casamento = outfit('casamento', ['evento', 'formal'])
  const catalogo = [vazio, treino, casamento]

  it('inclui os de ocasiões vazias — senão os outfits pré-v3 desapareciam', () => {
    expect(outfitsParaOcasiao(catalogo, 'casual').map((o) => o.nome)).toEqual([
      'serve para tudo',
    ])
  })

  it('inclui os marcados para a ocasião pedida', () => {
    expect(outfitsParaOcasiao(catalogo, 'desporto').map((o) => o.nome)).toEqual([
      'serve para tudo',
      'treino',
    ])
  })

  it('um outfit com várias ocasiões aparece em todas elas', () => {
    for (const ocasiao of ['evento', 'formal'] as Ocasiao[]) {
      expect(outfitsParaOcasiao(catalogo, ocasiao).map((o) => o.nome)).toContain(
        'casamento',
      )
    }
    expect(outfitsParaOcasiao(catalogo, 'desporto')).not.toContain(casamento)
  })

  it('não modifica a lista original nem os outfits', () => {
    const copia = [...catalogo]
    outfitsParaOcasiao(catalogo, 'formal')
    expect(catalogo).toEqual(copia)
    expect(casamento.ocasioes).toEqual(['evento', 'formal'])
  })

  it('devolve lista vazia quando nenhum outfit serve', () => {
    expect(outfitsParaOcasiao([treino], 'formal')).toEqual([])
  })
})

describe('descreverOcasioes', () => {
  it('diz "Todas as ocasiões" quando não há nenhuma marcada', () => {
    expect(descreverOcasioes([])).toBe('Todas as ocasiões')
  })

  it('usa os rótulos em português', () => {
    expect(descreverOcasioes(['desporto'])).toBe('Desporto')
  })

  it('junta várias pela ordem canónica, não pela de escolha', () => {
    expect(descreverOcasioes(['formal', 'casual'])).toBe('Casual · Formal')
  })
})
