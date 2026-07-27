// Helpers de peças partilhados entre páginas.

import { normalizar } from './texto'
import type { Peca } from '../types'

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
