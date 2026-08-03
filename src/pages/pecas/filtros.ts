import { nomeCategoria } from '../../lib/categorias'
import { correspondePeca } from '../../lib/pecas'
import { normalizar } from '../../lib/texto'
import type { CategoriaCustom, Peca } from '../../types'

/**
 * A peça corresponde à pesquisa do catálogo: os campos de sempre (nome, marca,
 * tecido, via `correspondePeca`) **mais** o nome da categoria como ela aparece
 * na UI. Quem criou um "Polo" procura por "polo" — a peça está guardada como
 * `tshirt` e sem isto não aparecia.
 *
 * `termo` já vem normalizado; vazio corresponde a tudo.
 */
export function correspondeBusca(
  peca: Peca,
  termo: string,
  categorias: CategoriaCustom[],
): boolean {
  if (!termo) return true
  if (correspondePeca(peca, termo)) return true
  return normalizar(nomeCategoria(peca, categorias)).includes(termo)
}

/** A peça tem pelo menos uma das tags escolhidas (facet único = OR). */
export function temAlgumaTag(peca: Peca, tags: string[]): boolean {
  if (tags.length === 0) return true
  return tags.some((t) => peca.tags.includes(t))
}

/** Universo de tags a mostrar nos chips: as sugeridas mais as já usadas. */
export function tagsDisponiveis(pecas: Peca[], sugeridas: string[]): string[] {
  const usadas = pecas.flatMap((p) => p.tags)
  return [...new Set([...sugeridas, ...usadas])]
}
