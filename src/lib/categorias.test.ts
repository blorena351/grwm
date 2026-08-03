import { describe, expect, it } from 'vitest'
import {
  categoriasEmUso,
  chaveCategoria,
  nomeCategoria,
  nomeDisponivel,
  opcoesCategoria,
} from './categorias'
import type { CategoriaCustom, Peca } from '../types'

const categoria = (
  id: number,
  nome: string,
  base: CategoriaCustom['base'],
): CategoriaCustom => ({ id, nome, base, createdAt: new Date('2026-08-01') })

const polo = categoria(1, 'Polo', 'tshirt')
const gabardina = categoria(2, 'Gabardina', 'casaco')

const peca = (over: Partial<Peca> = {}): Peca => ({
  foto: new Blob(['x']),
  categoria: 'tshirt',
  tecido: 'algodão',
  marca: 'x',
  tags: [],
  warmth: 1,
  waterproof: false,
  createdAt: new Date('2026-08-01'),
  ...over,
})

describe('nomeCategoria', () => {
  it('mostra o nome do utilizador quando a peça aponta para uma categoria sua', () => {
    expect(nomeCategoria(peca({ categoriaId: 1 }), [polo])).toBe('Polo')
  })

  it('mostra o rótulo da base quando a peça não tem categoria do utilizador', () => {
    expect(nomeCategoria(peca(), [polo])).toBe('T-shirt')
    expect(nomeCategoria(peca({ categoria: 'calcas' }), [])).toBe('Calças')
  })

  // O caso que interessa: apagar a categoria não pode deixar a peça sem nome.
  it('cai na base quando o categoriaId aponta para uma categoria apagada', () => {
    const orfa = peca({ categoria: 'tshirt', categoriaId: 99 })
    expect(nomeCategoria(orfa, [polo])).toBe('T-shirt')
    expect(nomeCategoria(orfa, [])).toBe('T-shirt')
  })
})

describe('chaveCategoria', () => {
  it('identifica a opção do utilizador e a base', () => {
    expect(chaveCategoria(peca({ categoriaId: 1 }), [polo])).toBe('custom:1')
    expect(chaveCategoria(peca(), [polo])).toBe('base:tshirt')
  })

  // Sem esta queda, uma peça órfã mostrava-se como "T-shirt" e não aparecia no
  // filtro "T-shirt" — invisível no catálogo.
  it('cai na base com um categoriaId órfão, tal como o nome', () => {
    expect(chaveCategoria(peca({ categoriaId: 99 }), [polo])).toBe('base:tshirt')
  })
})

describe('opcoesCategoria', () => {
  it('põe as base primeiro, pela ordem de sempre, e as do utilizador a seguir', () => {
    const opcoes = opcoesCategoria([polo, gabardina])
    expect(opcoes.slice(0, 2).map((o) => o.label)).toEqual(['Top', 'T-shirt'])
    expect(opcoes.slice(-2).map((o) => o.label)).toEqual(['Gabardina', 'Polo'])
    expect(opcoes).toHaveLength(13) // 11 base + 2 do utilizador
  })

  it('a ordem das do utilizador é alfabética, não a de entrada', () => {
    const daOrdemInversa = opcoesCategoria([polo, gabardina])
    const daOrdemDireta = opcoesCategoria([gabardina, polo])
    expect(daOrdemInversa.map((o) => o.chave)).toEqual(
      daOrdemDireta.map((o) => o.chave),
    )
  })

  it('leva o que a UI tem de gravar: a base para o motor e o id para o rótulo', () => {
    const opcoes = opcoesCategoria([polo])
    const escolhida = opcoes.find((o) => o.label === 'Polo')
    expect(escolhida).toMatchObject({
      chave: 'custom:1',
      categoria: 'tshirt', // é isto que o motor vê
      categoriaId: 1,
      custom: true,
    })

    const base = opcoes.find((o) => o.chave === 'base:tshirt')
    expect(base).toMatchObject({ categoria: 'tshirt', custom: false })
    expect(base?.categoriaId).toBeUndefined()
  })
})

describe('categoriasEmUso', () => {
  it('lista as base com peças e todas as do utilizador', () => {
    const pecas = [
      peca({ categoria: 'calcas' }),
      peca({ categoria: 'tshirt', categoriaId: 1 }),
    ]
    const chaves = categoriasEmUso(pecas, [polo, gabardina]).map((o) => o.chave)

    expect(chaves).toContain('base:calcas')
    // A base da peça que é um "Polo" não entra: no catálogo ela é um Polo.
    expect(chaves).not.toContain('base:tshirt')
    // Uma categoria acabada de criar, ainda sem peças, tem de aparecer.
    expect(chaves).toEqual(['base:calcas', 'custom:2', 'custom:1'])
  })

  it('a peça com categoria apagada volta a contar para a base', () => {
    const chaves = categoriasEmUso([peca({ categoriaId: 99 })], []).map(
      (o) => o.chave,
    )
    expect(chaves).toEqual(['base:tshirt'])
  })
})

describe('nomeDisponivel', () => {
  it('aceita um nome novo', () => {
    expect(nomeDisponivel('Polo', [])).toBe(true)
    expect(nomeDisponivel('Sweat com capuz', [polo])).toBe(true)
  })

  it('recusa duplicados ignorando acentos e maiúsculas', () => {
    expect(nomeDisponivel('pólo', [polo])).toBe(false)
    expect(nomeDisponivel('POLO', [polo])).toBe(false)
    expect(nomeDisponivel('  Polo  ', [polo])).toBe(false)
  })

  it('recusa nomes que colidem com um rótulo base', () => {
    expect(nomeDisponivel('Calças', [])).toBe(false)
    expect(nomeDisponivel('calcas', [])).toBe(false)
    expect(nomeDisponivel('acessorio', [])).toBe(false)
  })

  it('recusa um nome vazio', () => {
    expect(nomeDisponivel('', [])).toBe(false)
    expect(nomeDisponivel('   ', [])).toBe(false)
  })

  it('a renomear, a própria categoria não colide consigo (fica de fora da lista)', () => {
    const outras = [polo, gabardina].filter((c) => c.id !== polo.id)
    expect(nomeDisponivel('Polo', outras)).toBe(true)
  })
})
