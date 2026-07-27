import type { Peca } from '../../types'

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
