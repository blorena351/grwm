// Onde é que esta peça está a ser usada — a pergunta que o detalhe da peça
// existe para responder. Funções puras, testadas em `usos.test.ts`.

import type { CheckIn, Outfit } from '../../types'

/** Os outfits que incluem esta peça, pela ordem em que vieram. */
export function outfitsComPeca(outfits: Outfit[], pecaId: number): Outfit[] {
  return outfits.filter((outfit) => outfit.pecaIds.includes(pecaId))
}

/**
 * Quantas vezes a peça foi vestida: check-ins cujo `outfitId` é de um outfit
 * que **hoje** inclui a peça.
 *
 * O check-in guarda o outfit, não as peças — por isso a contagem lê a
 * composição atual dos outfits. Consequência assumida: tirar uma peça de um
 * outfit faz a contagem descer, porque deixa de ser verdade que os check-ins
 * desse outfit a vestiram. Contar de outra forma exigiria um histórico de
 * composição que o modelo de dados não tem, e inventá-lo seria mentir.
 *
 * Check-ins sem outfit (`outfitId: null`) e os de outfits já apagados não
 * contam — não há forma de saber que peças tinham.
 */
export function vezesVestida(
  checkins: CheckIn[],
  outfits: Outfit[],
  pecaId: number,
): number {
  const ids = new Set(
    outfitsComPeca(outfits, pecaId)
      .map((o) => o.id)
      .filter((id): id is number => id !== undefined),
  )
  return checkins.filter((c) => c.outfitId !== null && ids.has(c.outfitId))
    .length
}
