import { describe, expect, it } from 'vitest'
import { CORES, corDoSwatch } from './cores'

describe('corDoSwatch', () => {
  it('reconhece o nome do swatch, com ou sem maiúsculas', () => {
    expect(corDoSwatch('Azul')?.hex).toBe('#4A6FA5')
    expect(corDoSwatch('azul')?.nome).toBe('Azul')
    expect(corDoSwatch('  PRETO ')?.nome).toBe('Preto')
  })

  it('não confunde cor livre com swatch', () => {
    expect(corDoSwatch('azul-escuro')).toBeUndefined()
    expect(corDoSwatch('marfim')).toBeUndefined()
  })

  it('cor vazia não tem swatch', () => {
    expect(corDoSwatch('')).toBeUndefined()
    expect(corDoSwatch('   ')).toBeUndefined()
  })

  it('a paleta tem as 10 cores do design', () => {
    expect(CORES).toHaveLength(10)
  })
})
