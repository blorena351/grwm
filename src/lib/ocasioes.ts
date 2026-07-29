/**
 * Ocasiões (v3): funções puras partilhadas pelas páginas Hoje e Outfits.
 *
 * A regra que aqui vive uma só vez: **um outfit sem ocasiões marcadas serve
 * para qualquer ocasião**. Sem isso, todos os outfits criados antes da v3
 * (que nasceram com `ocasioes: []`) desapareciam de todas as sugestões no dia
 * em que a migração corresse.
 *
 * O motor de sugestão não sabe o que é uma ocasião: a filtragem acontece
 * antes da chamada (ver ARCHITECTURE.md → v3).
 */
import { OCASIAO_LABELS, OCASIOES } from '../types'
import type { Ocasiao, Outfit } from '../types'

/** Este outfit pode ser vestido nesta ocasião? Vazio = serve para todas. */
export function serveParaOcasiao(outfit: Outfit, ocasiao: Ocasiao): boolean {
  const suas = outfit.ocasioes ?? []
  return suas.length === 0 || suas.includes(ocasiao)
}

/** Os outfits elegíveis para uma ocasião, pela ordem em que vieram. */
export function outfitsParaOcasiao(
  outfits: Outfit[],
  ocasiao: Ocasiao,
): Outfit[] {
  return outfits.filter((outfit) => serveParaOcasiao(outfit, ocasiao))
}

/**
 * Texto para a UI: `"Todas as ocasiões"` quando não há nenhuma marcada
 * (é o comportamento real, não um erro), senão os rótulos pela ordem
 * canónica — `"Casual · Formal"`. Vem em caixa normal: quem o mostra
 * aplica-lhe a utility `micro`, que já põe tudo em maiúsculas.
 */
export function descreverOcasioes(ocasioes: Ocasiao[]): string {
  const marcadas = OCASIOES.filter((o) => ocasioes.includes(o))
  if (marcadas.length === 0) return 'Todas as ocasiões'
  return marcadas.map((o) => OCASIAO_LABELS[o]).join(' · ')
}
