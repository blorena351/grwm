import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { SimboloCuidado } from './SimboloCuidado'
import { DESENHOS } from './desenhos'
import { FAMILIAS_CUIDADOS, opcaoCuidado } from '../../types'

/** Todos os pares (família, valor) que o formulário vai oferecer. Se alguém
    acrescentar um valor à norma em `types.ts` e se esquecer do desenho, é
    aqui que rebenta — um símbolo em falta não pode chegar à app como um
    quadrado vazio. */
const pares = FAMILIAS_CUIDADOS.flatMap((familia) =>
  familia.opcoes.map((opcao) => ({
    familia: familia.chave,
    valor: opcao.valor,
    label: opcao.label,
  })),
)

describe('biblioteca de símbolos de conservação', () => {
  it('cobre as 5 famílias e os 19 valores da norma', () => {
    expect(FAMILIAS_CUIDADOS).toHaveLength(5)
    expect(pares).toHaveLength(19)
  })

  it.each(pares)('desenha $familia / $valor ($label)', ({ familia, valor }) => {
    const html = renderToStaticMarkup(
      <SimboloCuidado familia={familia} valor={valor} />,
    )

    expect(html).toContain('<svg')
    expect(html).toContain('role="img"')

    // O `<svg>` tem de trazer desenho lá dentro: um `<svg>` vazio passaria
    // pelo teste anterior e apareceria em branco na etiqueta.
    expect(html).toMatch(/<(path|circle|text)\b/)

    // `aria-label` em PT-PT, o da opção — sem ele o símbolo é mudo.
    const opcao = opcaoCuidado(familia, valor)!
    expect(html).toContain(`aria-label="${opcao.aria ?? opcao.label}"`)
  })

  it('não tem desenhos a mais do que os valores da norma', () => {
    const desenhados = Object.entries(DESENHOS).flatMap(([familia, valores]) =>
      Object.keys(valores).map((valor) => `${familia}/${valor}`),
    )
    expect(desenhados.sort()).toEqual(
      pares.map((p) => `${p.familia}/${p.valor}`).sort(),
    )
  })

  it('os três `nao` de famílias diferentes são desenhos diferentes', () => {
    const { branqueamento, ferro, limpezaSeco } = DESENHOS
    expect(new Set([branqueamento.nao, ferro.nao, limpezaSeco.nao]).size).toBe(3)
  })
})
