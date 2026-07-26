import { describe, expect, it } from 'vitest'
import { hojeISO } from './datas'

describe('hojeISO', () => {
  it('usa a data local, não UTC', () => {
    // 1 de março às 00:30 locais — em UTC ainda poderia ser 28/29 de fevereiro.
    expect(hojeISO(new Date(2026, 2, 1, 0, 30))).toBe('2026-03-01')
  })

  it('preenche mês e dia com zeros', () => {
    expect(hojeISO(new Date(2026, 6, 9, 12, 0))).toBe('2026-07-09')
  })
})
