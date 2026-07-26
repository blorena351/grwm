import type { ItemMala } from '../../types'

// Sincronização entre a mala sugerida pelo motor e a checklist persistida na
// viagem (`Viagem.mala`).

/**
 * Junta a sugestão do motor à checklist já guardada:
 *
 * - peças novas da sugestão entram no fim, com `feito: false`;
 * - peças já na checklist mantêm o seu `feito` e a sua posição;
 * - peças que saíram da sugestão **mantêm-se** — o modelo não distingue uma
 *   peça acrescentada à mão de uma que a sugestão deixou de propor, e apagar
 *   estado do utilizador é pior do que manter uma linha a mais (tirar uma
 *   peça é sempre possível no picker "Adicionar item").
 */
export function sincronizarMala(
  sugeridas: number[],
  guardada: ItemMala[] | undefined,
): ItemMala[] {
  const atual = guardada ?? []
  const jaNaMala = new Set(atual.map((item) => item.pecaId))

  const novas = sugeridas
    .filter((pecaId) => !jaNaMala.has(pecaId))
    .map((pecaId) => ({ pecaId, feito: false }))

  return [...atual, ...novas]
}

/** Assinatura estável de uma checklist, para comparar sem varrer arrays na UI. */
export const chaveMala = (mala: ItemMala[] | undefined): string =>
  (mala ?? []).map((item) => `${item.pecaId}:${item.feito ? 1 : 0}`).join(',')
