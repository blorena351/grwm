/**
 * Categorias criadas pelo utilizador (v5) — funções puras.
 *
 * O catálogo base (`Categoria`) é um union fechado porque alimenta o motor:
 * `PESO_CATEGORIA` e a base de `warmthSugerido`. Uma categoria do utilizador
 * é só um **rótulo** por cima de uma dessas bases — a peça guarda as duas
 * coisas (`categoria` para o motor, `categoriaId` para a UI), e é aqui que se
 * decide o que se mostra.
 *
 * A regra que atravessa o ficheiro todo: **a base é sempre a rede de
 * segurança**. Sem `categoriaId`, ou com um que já não resolve (categoria
 * apagada, backup de outro dispositivo), a peça mostra-se pela base — nunca
 * fica sem nome nem desaparece dos filtros.
 */
import { CATEGORIAS, CATEGORIA_LABELS } from '../types'
import type { Categoria, CategoriaCustom, Peca } from '../types'
import { normalizar } from './texto'

/** O que a peça precisa de ter para se saber como se chama. */
type PecaCategorizada = Pick<Peca, 'categoria' | 'categoriaId'>

/** Uma entrada do seletor de categoria (e dos chips de filtro). */
export interface OpcaoCategoria {
  /** Identidade estável da opção: `base:tshirt` ou `custom:3`. É o valor que
      o `<select>`/chip guarda e a `key` do React. */
  chave: string
  /** O que se mostra: o rótulo da base ou o nome que o utilizador deu. */
  label: string
  /** O que se grava em `Peca.categoria` — o motor só vê isto. */
  categoria: Categoria
  /** O que se grava em `Peca.categoriaId`; ausente nas categorias base. */
  categoriaId?: number
  /** Só as do utilizador se podem editar ou apagar. */
  custom: boolean
}

const chaveBase = (categoria: Categoria) => `base:${categoria}`

/** A categoria do utilizador desta peça, se existir e ainda existir. */
function customDaPeca(
  peca: PecaCategorizada,
  categorias: CategoriaCustom[],
): CategoriaCustom | undefined {
  if (peca.categoriaId === undefined) return undefined
  return categorias.find((c) => c.id === peca.categoriaId)
}

/**
 * Como esta peça se chama na UI: o nome da categoria do utilizador ou, na
 * falta dele, o rótulo da base.
 */
export function nomeCategoria(
  peca: PecaCategorizada,
  categorias: CategoriaCustom[],
): string {
  return customDaPeca(peca, categorias)?.nome ?? CATEGORIA_LABELS[peca.categoria]
}

/**
 * A opção a que esta peça pertence — para pré-seleccionar o formulário e para
 * comparar com o filtro escolhido no catálogo.
 *
 * Passa pela mesma resolução do que o nome de propósito: uma peça com um
 * `categoriaId` órfão tem de cair na base nos dois sítios, senão mostrava-se
 * como "T-shirt" e não aparecia no filtro "T-shirt".
 */
export function chaveCategoria(
  peca: PecaCategorizada,
  categorias: CategoriaCustom[],
): string {
  const custom = customDaPeca(peca, categorias)
  return custom ? `custom:${custom.id}` : chaveBase(peca.categoria)
}

/** Ordem alfabética em português (a ordenação do IndexedDB põe as maiúsculas
    antes das minúsculas e não sabe de acentos). */
const porNome = (a: CategoriaCustom, b: CategoriaCustom) =>
  a.nome.localeCompare(b.nome, 'pt')

/**
 * A lista do seletor do formulário: as categorias base pela ordem de sempre,
 * seguidas das do utilizador por ordem alfabética. Cada opção já traz o par
 * (`categoria`, `categoriaId`) que a peça tem de guardar.
 */
export function opcoesCategoria(
  categorias: CategoriaCustom[],
): OpcaoCategoria[] {
  const base: OpcaoCategoria[] = CATEGORIAS.map((c) => ({
    chave: chaveBase(c),
    label: CATEGORIA_LABELS[c],
    categoria: c,
    custom: false,
  }))
  const minhas: OpcaoCategoria[] = [...categorias]
    .sort(porNome)
    .map((c) => ({
      chave: `custom:${c.id}`,
      label: c.nome,
      categoria: c.base,
      categoriaId: c.id,
      custom: true,
    }))
  return [...base, ...minhas]
}

/**
 * Universo de opções para os chips de filtro do catálogo: as categorias base
 * **que têm peças** mais **todas** as do utilizador — mesmo vazias, senão uma
 * categoria acabada de criar não aparecia no filtro (é o mesmo critério de
 * `tagsDisponiveis`).
 */
export function categoriasEmUso(
  pecas: PecaCategorizada[],
  categorias: CategoriaCustom[],
): OpcaoCategoria[] {
  const usadas = new Set(pecas.map((p) => chaveCategoria(p, categorias)))
  return opcoesCategoria(categorias).filter(
    (o) => o.custom || usadas.has(o.chave),
  )
}

const ROTULOS_BASE = CATEGORIAS.map((c) => normalizar(CATEGORIA_LABELS[c]))

/**
 * Se este nome pode ser usado numa categoria nova. Recusa:
 * - nomes vazios (ou só espaços);
 * - nomes já usados, ignorando acentos e maiúsculas ("Polo" ≡ "pólo");
 * - nomes que colidem com um rótulo base — outra "Calças" não faz sentido.
 *
 * A renomear, passar `categorias` sem a que está a ser editada (senão ela
 * colide consigo própria).
 */
export function nomeDisponivel(
  nome: string,
  categorias: CategoriaCustom[],
): boolean {
  const alvo = normalizar(nome)
  if (alvo === '') return false
  if (ROTULOS_BASE.includes(alvo)) return false
  return !categorias.some((c) => normalizar(c.nome) === alvo)
}
