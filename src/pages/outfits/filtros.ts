import { normalizar } from '../../lib/texto'
import { CATEGORIA_LABELS, type Outfit, type Peca } from '../../types'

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

/** A peça corresponde ao termo (nome, cor, marca ou tecido), para o picker. */
export function correspondePeca(peca: Peca, termo: string): boolean {
  if (!termo) return true
  const alvo = normalizar(
    [peca.nome ?? '', peca.cor, peca.marca, peca.tecido].join(' '),
  )
  return alvo.includes(termo)
}

/** Tags do outfit = união das tags das suas peças, sem repetir. */
export function tagsDoOutfit(pecas: Peca[]): string[] {
  return [...new Set(pecas.flatMap((p) => p.tags))]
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
