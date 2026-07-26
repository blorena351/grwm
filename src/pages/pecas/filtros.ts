import { normalizar } from '../../lib/texto'
import type { Peca } from '../../types'

/**
 * A peça corresponde ao termo de pesquisa (nome, cor, marca ou tecido).
 * `termo` já vem normalizado; vazio corresponde a tudo.
 */
export function correspondePeca(peca: Peca, termo: string): boolean {
  if (!termo) return true
  const alvo = normalizar(
    [peca.nome ?? '', peca.cor, peca.marca, peca.tecido].join(' '),
  )
  return alvo.includes(termo)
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
