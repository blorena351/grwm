import { outfitsParaOcasiao } from '../../lib/ocasioes'
import { normalizar } from '../../lib/texto'
import {
  CATEGORIA_LABELS,
  type Ocasiao,
  type Outfit,
  type Peca,
} from '../../types'

/** Como a peça se chama na UI: o nome, ou o rótulo da categoria. */
export function nomeDaPeca(peca: Peca): string {
  return peca.nome?.trim() || CATEGORIA_LABELS[peca.categoria]
}

/**
 * O outfit corresponde ao termo pelo seu nome ou pelo nome das peças que o
 * compõem. `termo` já vem normalizado; vazio corresponde a tudo.
 */
export function correspondeOutfit(
  outfit: Outfit,
  pecas: Peca[],
  termo: string,
): boolean {
  if (!termo) return true
  const alvo = normalizar([outfit.nome, ...pecas.map(nomeDaPeca)].join(' '))
  return alvo.includes(termo)
}

/** Tags do outfit = união das tags das suas peças, sem repetir. */
export function tagsDoOutfit(pecas: Peca[]): string[] {
  return [...new Set(pecas.flatMap((p) => p.tags))]
}

/** Outfit por marcar: não tem nenhuma ocasião: serve para todas. */
export function semOcasiao(outfit: Outfit): boolean {
  return (outfit.ocasioes ?? []).length === 0
}

/**
 * Filtro de ocasião do catálogo: uma ocasião, os que estão `'por-marcar'`,
 * ou `null` (sem filtro).
 */
export type FiltroOcasiao = Ocasiao | 'por-marcar' | null

/**
 * Filtrar por uma ocasião inclui os outfits sem ocasião marcada — é a regra
 * do `serveParaOcasiao`: vazio serve para todas. A lista avisa quantos são,
 * para a contagem não enganar.
 */
export function filtrarPorOcasiao(
  outfits: Outfit[],
  filtro: FiltroOcasiao,
): Outfit[] {
  if (filtro === null) return outfits
  if (filtro === 'por-marcar') return outfits.filter(semOcasiao)
  return outfitsParaOcasiao(outfits, filtro)
}

/**
 * Ordem do catálogo: favoritos primeiro, e dentro de cada grupo os mais
 * recentes à frente.
 */
export function ordenarOutfits(outfits: Outfit[]): Outfit[] {
  return [...outfits].sort((a, b) => {
    if (a.favorito !== b.favorito) return a.favorito ? -1 : 1
    return b.createdAt.getTime() - a.createdAt.getTime()
  })
}
