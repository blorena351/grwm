import { normalizar } from '../../lib/texto'

/** Paleta de cores predominantes (ver DESIGN.md). O que fica guardado em
    `Peca.cor` é sempre o NOME — o hex existe só para desenhar o swatch. */
export interface Cor {
  nome: string
  hex: string
}

export const CORES: Cor[] = [
  { nome: 'Branco', hex: '#FFFFFF' },
  { nome: 'Preto', hex: '#1A1A1A' },
  { nome: 'Cinza', hex: '#9CA3AF' },
  { nome: 'Bege', hex: '#D6C7B2' },
  { nome: 'Castanho', hex: '#8B6F52' },
  { nome: 'Azul', hex: '#4A6FA5' },
  { nome: 'Verde', hex: '#5F7052' },
  { nome: 'Vermelho', hex: '#A94442' },
  { nome: 'Rosa', hex: '#D8A7B1' },
  { nome: 'Amarelo', hex: '#D9B84A' },
]

/**
 * Swatch correspondente a uma cor guardada, comparando sem acentos nem
 * maiúsculas. `undefined` quando é cor livre ("azul-escuro") ou está vazia —
 * nesse caso o formulário mostra o campo de texto.
 */
export function corDoSwatch(cor: string): Cor | undefined {
  const alvo = normalizar(cor)
  if (!alvo) return undefined
  return CORES.find((c) => normalizar(c.nome) === alvo)
}
