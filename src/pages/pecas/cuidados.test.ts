import { describe, expect, it } from 'vitest'
import { cuidadosPreenchidos, normalizarCuidados } from './cuidados'

describe('normalizarCuidados', () => {
  it('sem nenhuma família preenchida devolve undefined, não {}', () => {
    expect(normalizarCuidados({})).toBeUndefined()
    expect(normalizarCuidados({ lavagem: undefined })).toBeUndefined()
  })

  it('guarda só as famílias preenchidas', () => {
    expect(normalizarCuidados({ lavagem: '30', ferro: 'nao' })).toEqual({
      lavagem: '30',
      ferro: 'nao',
    })
  })

  it('não deixa chaves vazias no objeto guardado', () => {
    const cuidados = normalizarCuidados({ lavagem: '40', secagem: undefined })
    expect(Object.keys(cuidados ?? {})).toEqual(['lavagem'])
  })

  it('o mesmo valor em famílias diferentes não se confunde', () => {
    expect(
      normalizarCuidados({
        branqueamento: 'nao',
        ferro: 'nao',
        limpezaSeco: 'nao',
      }),
    ).toEqual({ branqueamento: 'nao', ferro: 'nao', limpezaSeco: 'nao' })
  })
})

describe('cuidadosPreenchidos', () => {
  it('peça sem cuidados não tem nada a mostrar', () => {
    expect(cuidadosPreenchidos(undefined)).toEqual([])
    expect(cuidadosPreenchidos({})).toEqual([])
  })

  it('segue a ordem das famílias da etiqueta, não a de escrita', () => {
    const lista = cuidadosPreenchidos({ ferro: 'media', lavagem: '30' })
    expect(lista.map((c) => c.familia)).toEqual(['lavagem', 'ferro'])
  })

  it('traz o rótulo do par família + valor', () => {
    const lista = cuidadosPreenchidos({ ferro: 'nao', limpezaSeco: 'nao' })
    expect(lista.map((c) => c.label)).toEqual([
      'Não passar a ferro',
      'Não limpar a seco',
    ])
  })

  it('ignora valores que não existem na norma', () => {
    const lista = cuidadosPreenchidos({
      lavagem: '50' as never,
      ferro: 'alta',
    })
    expect(lista.map((c) => c.familia)).toEqual(['ferro'])
  })
})
