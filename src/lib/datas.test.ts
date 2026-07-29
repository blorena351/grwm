import { describe, expect, it } from 'vitest'
import { hojeISO, meioDiaLocal } from './datas'

describe('hojeISO', () => {
  it('usa a data local, não UTC', () => {
    // 1 de março às 00:30 locais — em UTC ainda poderia ser 28/29 de fevereiro.
    expect(hojeISO(new Date(2026, 2, 1, 0, 30))).toBe('2026-03-01')
  })

  it('preenche mês e dia com zeros', () => {
    expect(hojeISO(new Date(2026, 6, 9, 12, 0))).toBe('2026-07-09')
  })
})

describe('meioDiaLocal', () => {
  it('devolve o meio-dia local do dia pedido', () => {
    const data = meioDiaLocal('2026-07-20')
    expect(data.getFullYear()).toBe(2026)
    expect(data.getMonth()).toBe(6)
    expect(data.getDate()).toBe(20)
    expect(data.getHours()).toBe(12)
  })

  it('não escorrega de dia — é o ponto de `hojeISO`', () => {
    // Com `new Date('2026-07-20')` (UTC) isto falharia a ocidente de Greenwich.
    expect(hojeISO(meioDiaLocal('2026-07-20'))).toBe('2026-07-20')
    expect(hojeISO(meioDiaLocal('2026-01-01'))).toBe('2026-01-01')
  })
})
