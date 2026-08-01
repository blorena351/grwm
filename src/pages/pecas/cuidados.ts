import {
  FAMILIAS_CUIDADOS,
  opcaoCuidado,
  type Cuidados,
  type FamiliaCuidado,
  type ValorCuidado,
} from '../../types'

/** Estado do seletor do formulário: no máximo uma escolha por família, e uma
    família pode não ter nenhuma (a etiqueta não fala de tudo). */
export type EscolhasCuidados = Partial<Record<FamiliaCuidado, ValorCuidado>>

/**
 * As escolhas do seletor prontas para gravar: só as famílias preenchidas.
 *
 * Nenhuma família preenchida devolve `undefined`, não `{}` — a peça fica sem
 * o campo `cuidados` em vez de ficar com um objeto vazio na base, e ao editar
 * o Dexie apaga a propriedade (um `update` com `undefined` remove-a).
 */
export function normalizarCuidados(
  escolhas: EscolhasCuidados,
): Cuidados | undefined {
  const preenchidas = FAMILIAS_CUIDADOS.filter(
    (f) => escolhas[f.chave] !== undefined,
  )
  if (preenchidas.length === 0) return undefined
  return Object.fromEntries(
    preenchidas.map((f) => [f.chave, escolhas[f.chave]]),
  ) as Cuidados
}

export interface CuidadoPreenchido {
  familia: FamiliaCuidado
  valor: ValorCuidado
  /** Rótulo em texto — o símbolo nunca aparece sozinho (ver DESIGN.md). */
  label: string
}

/**
 * Os cuidados de uma peça pela ordem das famílias na etiqueta, prontos a
 * desenhar. Um valor que não exista na norma (backup antigo, dados à mão)
 * fica de fora em vez de aparecer como um símbolo em branco.
 */
export function cuidadosPreenchidos(
  cuidados: Cuidados | undefined,
): CuidadoPreenchido[] {
  if (!cuidados) return []
  const lista: CuidadoPreenchido[] = []
  for (const familia of FAMILIAS_CUIDADOS) {
    const valor = cuidados[familia.chave]
    if (valor === undefined) continue
    const opcao = opcaoCuidado(familia.chave, valor)
    if (opcao) lista.push({ familia: familia.chave, valor, label: opcao.label })
  }
  return lista
}
