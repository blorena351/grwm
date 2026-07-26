import { describe, expect, it } from 'vitest'
import { chaveMala, sincronizarMala } from './mala'

describe('sincronizarMala', () => {
  it('monta a checklist na primeira abertura, tudo por fazer', () => {
    expect(sincronizarMala([1, 2], undefined)).toEqual([
      { pecaId: 1, feito: false },
      { pecaId: 2, feito: false },
    ])
  })

  it('mantém o feito das peças que continuam sugeridas', () => {
    const guardada = [
      { pecaId: 1, feito: true },
      { pecaId: 2, feito: false },
    ]
    expect(sincronizarMala([1, 2], guardada)).toEqual(guardada)
  })

  it('acrescenta no fim as peças novas da sugestão', () => {
    expect(sincronizarMala([1, 3], [{ pecaId: 1, feito: true }])).toEqual([
      { pecaId: 1, feito: true },
      { pecaId: 3, feito: false },
    ])
  })

  it('não apaga peças que já não estão na sugestão', () => {
    // Ex.: peça acrescentada à mão, ou sugestão recalculada com outra previsão.
    expect(sincronizarMala([2], [{ pecaId: 9, feito: true }])).toEqual([
      { pecaId: 9, feito: true },
      { pecaId: 2, feito: false },
    ])
  })
})

describe('chaveMala', () => {
  it('muda quando um item é marcado', () => {
    expect(chaveMala([{ pecaId: 1, feito: false }])).not.toBe(
      chaveMala([{ pecaId: 1, feito: true }]),
    )
  })

  it('trata mala ausente como vazia', () => {
    expect(chaveMala(undefined)).toBe(chaveMala([]))
  })
})
