import { normalizar } from '../../lib/texto'
import type { Categoria, Warmth } from '../../types'

// Base de warmth por categoria — ponto de partida da heurística.
const BASE: Record<Categoria, number> = {
  casaco: 4,
  camisola: 3,
  camisa: 2,
  calcas: 2,
  saia: 2,
  vestido: 2,
  sapatos: 2,
  top: 1,
  tshirt: 1,
  calcoes: 1,
  acessorio: 1,
}

// Tecidos que aquecem acima da média da categoria. `\blas?\b` apanha "lã"/"lãs"
// já sem acentos, sem casar com palavras como "elastano".
const TECIDO_QUENTE = /\blas?\b|flanela/

/**
 * Sugestão de warmth a partir da categoria e do tecido: base da categoria,
 * +1 se o tecido tiver lã ou flanela, limitado a 1–5.
 * Desde a v4 é o único autor do warmth: já não há campo no formulário, por
 * isso o valor daqui é o que fica guardado (ver ARCHITECTURE.md → v4).
 */
export function warmthSugerido(categoria: Categoria, tecido: string): Warmth {
  const bonus = TECIDO_QUENTE.test(normalizar(tecido)) ? 1 : 0
  return Math.min(5, Math.max(1, BASE[categoria] + bonus)) as Warmth
}
