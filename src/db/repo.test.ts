import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { GrwmDB, db } from './schema'
import {
  categoriasRepo,
  checkinsRepo,
  outfitsRepo,
  pecasRepo,
  viagensRepo,
} from './repo'
import type { CheckIn, DailyWeather, Outfit, Peca, Viagem } from '../types'

const weather = (date: string): DailyWeather => ({
  date,
  tMin: 12,
  tMax: 20,
  apparentMin: 11,
  apparentMax: 19,
  precipProb: 10,
  windMax: 8,
  weatherCode: 1,
})

const novaPeca = (over: Partial<Peca> = {}): Omit<Peca, 'id'> => ({
  foto: new Blob(['x']),
  categoria: 'camisola',
  tecido: 'lã',
  marca: 'x',
  tags: [],
  warmth: 3,
  waterproof: false,
  createdAt: new Date('2026-07-20'),
  ...over,
})

const novoOutfit = (over: Partial<Outfit> = {}): Omit<Outfit, 'id'> => ({
  foto: new Blob(['x']),
  nome: 'casual',
  pecaIds: [],
  favorito: false,
  ocasioes: [],
  createdAt: new Date('2026-07-20'),
  ...over,
})

const novaViagem = (over: Partial<Viagem> = {}): Omit<Viagem, 'id'> => ({
  destino: { nome: 'Porto', lat: 41.15, lon: -8.61, pais: 'Portugal' },
  dataInicio: '2026-08-01',
  dataFim: '2026-08-05',
  createdAt: new Date('2026-07-20'),
  ...over,
})

const novoCheckIn = (over: Partial<CheckIn> = {}): Omit<CheckIn, 'id'> => ({
  date: '2026-07-26',
  outfitId: null,
  criadoEm: new Date('2026-07-26T08:00:00'),
  sugeridos: [],
  weather: weather('2026-07-26'),
  ...over,
})

beforeEach(async () => {
  await Promise.all([
    db.pecas.clear(),
    db.outfits.clear(),
    db.viagens.clear(),
    db.checkins.clear(),
    db.categorias.clear(),
  ])
})

describe('pecasRepo', () => {
  it('faz add, getById, update e delete', async () => {
    const id = await pecasRepo.add(novaPeca())
    expect((await pecasRepo.getById(id))?.marca).toBe('x')

    await pecasRepo.update(id, { marca: 'Uniqlo', warmth: 5 })
    const atualizada = await pecasRepo.getById(id)
    expect(atualizada?.marca).toBe('Uniqlo')
    expect(atualizada?.warmth).toBe(5)

    await pecasRepo.delete(id)
    expect(await pecasRepo.getById(id)).toBeUndefined()
  })

  it('getAll devolve a peça mais recente primeiro', async () => {
    await pecasRepo.add(novaPeca({ marca: 'antiga', createdAt: new Date('2026-01-01') }))
    await pecasRepo.add(novaPeca({ marca: 'nova', createdAt: new Date('2026-07-01') }))

    expect((await pecasRepo.getAll()).map((p) => p.marca)).toEqual(['nova', 'antiga'])
  })
})

describe('pecasRepo — defaults v2', () => {
  it('preenche `tags` quando o chamador não as dá', async () => {
    const { tags: _ignorado, ...semTags } = novaPeca()
    const id = await pecasRepo.add(semTags)
    expect((await pecasRepo.getById(id))?.tags).toEqual([])
  })
})

describe('categoriasRepo', () => {
  it('faz add, getById, update e getAll por ordem de criação', async () => {
    const polo = await categoriasRepo.add({
      nome: 'Polo',
      base: 'tshirt',
      createdAt: new Date('2026-08-01'),
    })
    await categoriasRepo.add({
      nome: 'Gabardina',
      base: 'casaco',
      createdAt: new Date('2026-08-02'),
    })

    expect((await categoriasRepo.getById(polo))?.base).toBe('tshirt')
    await categoriasRepo.update(polo, { nome: 'Pólo' })
    expect((await categoriasRepo.getById(polo))?.nome).toBe('Pólo')

    expect((await categoriasRepo.getAll()).map((c) => c.nome)).toEqual([
      'Pólo',
      'Gabardina',
    ])
  })

  it('carimba a data quando o chamador não a dá', async () => {
    const antes = Date.now()
    const id = await categoriasRepo.add({ nome: 'Polo', base: 'tshirt' })
    const guardada = await categoriasRepo.getById(id)
    expect(guardada?.createdAt).toBeInstanceOf(Date)
    expect(guardada!.createdAt.getTime()).toBeGreaterThanOrEqual(antes)
  })

  // O que nunca pode acontecer: perder roupa por causa de uma etiqueta.
  it('remover devolve as peças à base sem apagar nenhuma', async () => {
    const polo = await categoriasRepo.add({ nome: 'Polo', base: 'tshirt' })
    const outra = await categoriasRepo.add({ nome: 'Gabardina', base: 'casaco' })

    const doPolo = await pecasRepo.add(
      novaPeca({ nome: 'Lacoste azul', categoria: 'tshirt', categoriaId: polo }),
    )
    const tambemDoPolo = await pecasRepo.add(
      novaPeca({ categoria: 'tshirt', categoriaId: polo }),
    )
    const daGabardina = await pecasRepo.add(
      novaPeca({ categoria: 'casaco', categoriaId: outra }),
    )
    const semCategoria = await pecasRepo.add(novaPeca({ categoria: 'calcas' }))

    await categoriasRepo.remover(polo)

    expect(await categoriasRepo.getById(polo)).toBeUndefined()
    expect(await db.pecas.count()).toBe(4) // nenhuma peça se perdeu

    // As peças da categoria apagada ficam SEM a propriedade (não com
    // `undefined` lá dentro) e mantêm tudo o resto — em especial a base, que é
    // o que o motor lê.
    const peca = await pecasRepo.getById(doPolo)
    expect(peca).not.toHaveProperty('categoriaId')
    expect(peca?.nome).toBe('Lacoste azul')
    expect(peca?.categoria).toBe('tshirt')
    expect(peca?.warmth).toBe(3)
    expect(await pecasRepo.getById(tambemDoPolo)).not.toHaveProperty(
      'categoriaId',
    )

    // As outras não são tocadas.
    expect((await pecasRepo.getById(daGabardina))?.categoriaId).toBe(outra)
    expect(await pecasRepo.getById(semCategoria)).not.toHaveProperty(
      'categoriaId',
    )
    expect(await categoriasRepo.getById(outra)).toBeDefined()
  })

  it('remover uma categoria sem peças não mexe em nada', async () => {
    const id = await categoriasRepo.add({ nome: 'Polo', base: 'tshirt' })
    const pecaId = await pecasRepo.add(novaPeca())

    await categoriasRepo.remover(id)

    expect(await categoriasRepo.getAll()).toEqual([])
    expect((await pecasRepo.getById(pecaId))?.marca).toBe('x')
  })
})

describe('outfitsRepo', () => {
  it('guarda a ligação às peças', async () => {
    const id = await outfitsRepo.add(novoOutfit({ pecaIds: [1, 2, 3] }))
    expect((await outfitsRepo.getById(id))?.pecaIds).toEqual([1, 2, 3])

    await outfitsRepo.update(id, { pecaIds: [4] })
    expect((await outfitsRepo.getById(id))?.pecaIds).toEqual([4])
  })

  it('nasce sem ocasiões — vazio serve para qualquer ocasião', async () => {
    const { ocasioes: _fora, ...semOcasioes } = novoOutfit()
    const id = await outfitsRepo.add(semOcasioes)
    expect((await outfitsRepo.getById(id))?.ocasioes).toEqual([])
  })

  it('nasce sem favorito e o toggle alterna nos dois sentidos', async () => {
    const id = await outfitsRepo.add(novoOutfit())
    expect((await outfitsRepo.getById(id))?.favorito).toBe(false)

    expect(await outfitsRepo.toggleFavorito(id)).toBe(true)
    expect((await outfitsRepo.getById(id))?.favorito).toBe(true)

    expect(await outfitsRepo.toggleFavorito(id)).toBe(false)
    expect((await outfitsRepo.getById(id))?.favorito).toBe(false)
  })
})

describe('viagensRepo', () => {
  it('ordena por data de início descendente', async () => {
    await viagensRepo.add(novaViagem({ dataInicio: '2026-08-01' }))
    await viagensRepo.add(novaViagem({ dataInicio: '2026-09-10' }))

    expect((await viagensRepo.getAll()).map((v) => v.dataInicio)).toEqual([
      '2026-09-10',
      '2026-08-01',
    ])
  })

  it('updateMala substitui a checklist guardada', async () => {
    const id = await viagensRepo.add(novaViagem())
    expect((await viagensRepo.getById(id))?.mala).toBeUndefined()

    await viagensRepo.updateMala(id, [
      { pecaId: 1, feito: false },
      { pecaId: 2, feito: true },
    ])
    expect((await viagensRepo.getById(id))?.mala).toEqual([
      { pecaId: 1, feito: false },
      { pecaId: 2, feito: true },
    ])

    await viagensRepo.updateMala(id, [{ pecaId: 3, feito: false }])
    expect((await viagensRepo.getById(id))?.mala).toEqual([
      { pecaId: 3, feito: false },
    ])
  })
})

describe('checkinsRepo', () => {
  const as = (d: string) => new Date(`2026-07-26T${d}:00`)

  it('devolve todos os check-ins do dia, por ordem cronológica', async () => {
    await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('12:30'), ocasiao: 'formal' }),
    )
    await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('07:15'), ocasiao: 'desporto' }),
    )
    await checkinsRepo.adicionar(novoCheckIn({ date: '2026-07-27' }))

    const doDia = await checkinsRepo.getByDate('2026-07-26')
    expect(doDia.map((c) => c.ocasiao)).toEqual(['desporto', 'formal'])
    expect(await checkinsRepo.getByDate('2026-07-20')).toEqual([])
  })

  it('aceita vários check-ins no mesmo dia — vestir-se duas vezes é normal', async () => {
    await checkinsRepo.adicionar(novoCheckIn({ ocasiao: 'desporto' }))
    await checkinsRepo.adicionar(novoCheckIn({ ocasiao: 'formal' }))
    expect(await db.checkins.count()).toBe(2)
  })

  it('adicionar carimba a hora quando o chamador não a dá', async () => {
    const { criadoEm: _fora, ...semHora } = novoCheckIn()
    const antes = Date.now()
    const id = await checkinsRepo.adicionar(semHora)
    const guardado = await checkinsRepo.getById(id)

    expect(guardado?.criadoEm).toBeInstanceOf(Date)
    expect(guardado!.criadoEm.getTime()).toBeGreaterThanOrEqual(antes)
    // A ocasião não se inventa: quem não a escolheu fica sem ela.
    expect(guardado?.ocasiao).toBeUndefined()
  })

  it('remover apaga só aquele check-in', async () => {
    const manha = await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('07:15') }),
    )
    await checkinsRepo.adicionar(novoCheckIn({ criadoEm: as('12:30') }))

    await checkinsRepo.remover(manha)
    const restantes = await checkinsRepo.getByDate('2026-07-26')
    expect(restantes).toHaveLength(1)
    expect(restantes[0].criadoEm.getHours()).toBe(12)
  })

  it('getAll devolve o mais recente primeiro, ao instante e não ao dia', async () => {
    await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('07:15'), outfitId: 1 }),
    )
    await checkinsRepo.adicionar(
      novoCheckIn({ date: '2026-07-24', criadoEm: new Date('2026-07-24T09:00:00'), outfitId: 2 }),
    )
    await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('19:40'), outfitId: 3 }),
    )

    expect((await checkinsRepo.getAll()).map((c) => c.outfitId)).toEqual([
      3, 1, 2,
    ])
  })

  it('não deixa cair check-ins sem `criadoEm` (backup antigo restaurado)', async () => {
    const { criadoEm: _fora, ...semHora } = novoCheckIn({ outfitId: 5 })
    await db.checkins.add(semHora as CheckIn)
    await checkinsRepo.adicionar(
      novoCheckIn({ criadoEm: as('19:40'), outfitId: 6 }),
    )

    expect((await checkinsRepo.getAll()).map((c) => c.outfitId)).toEqual([6, 5])
    expect(await checkinsRepo.getByDate('2026-07-26')).toHaveLength(2)
  })
})

// A migração é a parte arriscada de cada versão: o guarda-roupa real do Bruno
// já vive numa base antiga. Aqui simula-se essa base e abre-se com o schema
// atual.
const V1_STORES = {
  pecas: '++id, categoria, warmth, waterproof, createdAt',
  outfits: '++id, nome, createdAt',
  viagens: '++id, dataInicio, dataFim, createdAt',
  checkins: '++id, &date, outfitId',
}

const V2_PECAS = '++id, categoria, warmth, waterproof, createdAt, *tags'

const meteo = {
  date: '2026-07-26',
  tMin: 12,
  tMax: 20,
  apparentMin: 11,
  apparentMax: 19,
  precipProb: 10,
  windMax: 8,
  weatherCode: 1,
}

describe('migração v1 → v5', () => {
  const NOME = 'grwm-teste-migracao'

  it('preenche os defaults sem perder os dados existentes', async () => {
    await Dexie.delete(NOME)

    // 1. Base tal como existia na v1 (sem `nome`, `tags`, `favorito`, `mala`).
    const v1 = new Dexie(NOME)
    v1.version(1).stores(V1_STORES)
    await v1.open()
    const pecaId = (await v1.table('pecas').add({
      foto: new Blob(['x']),
      categoria: 'casaco',
      cor: 'azul',
      tecido: 'ganga',
      marca: 'Levis',
      warmth: 4,
      waterproof: false,
      createdAt: new Date('2026-01-15'),
    })) as number
    const outfitId = (await v1.table('outfits').add({
      foto: new Blob(['x']),
      nome: 'sexta-feira',
      pecaIds: [pecaId],
      createdAt: new Date('2026-01-16'),
    })) as number
    const viagemId = (await v1.table('viagens').add({
      destino: { nome: 'Berlim', lat: 52.52, lon: 13.4, pais: 'Alemanha' },
      dataInicio: '2026-03-02',
      dataFim: '2026-03-06',
      createdAt: new Date('2026-01-17'),
    })) as number
    const checkinId = (await v1.table('checkins').add({
      date: '2026-01-18',
      outfitId,
      sugeridos: [outfitId],
      weather: { ...meteo, date: '2026-01-18' },
    })) as number
    v1.close()

    // 2. Abrir a mesma base com o schema atual dispara o upgrade.
    const v2 = new GrwmDB(NOME)
    await v2.open()
    expect(v2.verno).toBe(5)

    const peca = await v2.pecas.get(pecaId)
    expect(peca?.tags).toEqual([])
    expect(peca?.nome).toBeUndefined()
    expect(peca?.marca).toBe('Levis') // dados v1 intactos
    expect(peca?.tecido).toBe('ganga')
    expect(peca?.warmth).toBe(4)
    // A v4 leva a cor consigo, mesmo vindo de uma base v1.
    expect(peca).not.toHaveProperty('cor')

    const outfit = await v2.outfits.get(outfitId)
    expect(outfit?.favorito).toBe(false)
    expect(outfit?.ocasioes).toEqual([])
    expect(outfit?.nome).toBe('sexta-feira')
    expect(outfit?.pecaIds).toEqual([pecaId])

    const viagem = await v2.viagens.get(viagemId)
    expect(viagem?.mala).toBeUndefined()
    expect(viagem?.destino.nome).toBe('Berlim')
    expect(viagem?.dataInicio).toBe('2026-03-02')

    const checkin = await v2.checkins.get(checkinId)
    expect(checkin?.criadoEm).toBeInstanceOf(Date)
    expect(checkin?.ocasiao).toBeUndefined()
    expect(checkin?.outfitId).toBe(outfitId)
    expect(checkin?.sugeridos).toEqual([outfitId])

    // 3. Os índices novos ficam utilizáveis depois da migração.
    await v2.pecas.update(pecaId, { tags: ['Casual', 'Trabalho'] })
    expect(await v2.pecas.where('tags').equals('Trabalho').count()).toBe(1)

    v2.close()
    await Dexie.delete(NOME)
  })
})

// O salto que interessa agora: a base do Bruno está em v2 (4 peças, 2 outfits
// e check-ins reais). Tirar a unicidade de `checkins.date` obriga o Dexie a
// recriar o índice — se algo corresse mal, perdiam-se check-ins.
describe('migração v2 → v5', () => {
  const NOME = 'grwm-teste-migracao-v3'

  const abrirV2 = async () => {
    const v2 = new Dexie(NOME)
    v2.version(1).stores(V1_STORES)
    v2.version(2).stores({ pecas: V2_PECAS })
    await v2.open()
    return v2
  }

  it('dá ocasiões aos outfits e criadoEm aos check-ins, sem perder nada', async () => {
    await Dexie.delete(NOME)

    const v2 = await abrirV2()
    const pecaId = (await v2.table('pecas').add({
      foto: new Blob(['x']),
      nome: 'Camisola de lã',
      categoria: 'camisola',
      cor: 'bege',
      tecido: 'lã',
      marca: 'Uniqlo',
      tags: ['Casual'],
      warmth: 4,
      waterproof: false,
      createdAt: new Date('2026-05-02'),
    })) as number
    const outfitId = (await v2.table('outfits').add({
      foto: new Blob(['x']),
      nome: 'sexta-feira',
      pecaIds: [pecaId],
      favorito: true,
      createdAt: new Date('2026-05-03'),
    })) as number
    const checkinId = (await v2.table('checkins').add({
      date: '2026-07-20',
      outfitId,
      sugeridos: [outfitId],
      weather: { ...meteo, date: '2026-07-20' },
    })) as number
    await v2.table('checkins').add({
      date: '2026-07-21',
      outfitId: null,
      sugeridos: [],
      weather: { ...meteo, date: '2026-07-21' },
    })
    v2.close()

    const v3 = new GrwmDB(NOME)
    await v3.open()
    expect(v3.verno).toBe(5)

    // Nada se perdeu.
    expect(await v3.pecas.count()).toBe(1)
    expect(await v3.checkins.count()).toBe(2)
    const peca = await v3.pecas.get(pecaId)
    expect(peca?.nome).toBe('Camisola de lã')
    expect(peca?.tags).toEqual(['Casual'])

    // Outfits ganham `ocasioes: []` — vazio = serve para todas.
    const outfit = await v3.outfits.get(outfitId)
    expect(outfit?.ocasioes).toEqual([])
    expect(outfit?.favorito).toBe(true)
    expect(outfit?.pecaIds).toEqual([pecaId])

    // Check-ins ganham `criadoEm` ao meio-dia LOCAL da sua data — e continuam
    // sem `ocasiao`, que ninguém sabe qual era.
    const checkin = await v3.checkins.get(checkinId)
    expect(checkin?.criadoEm).toBeInstanceOf(Date)
    expect(checkin?.criadoEm.getFullYear()).toBe(2026)
    expect(checkin?.criadoEm.getMonth()).toBe(6)
    expect(checkin?.criadoEm.getDate()).toBe(20)
    expect(checkin?.criadoEm.getHours()).toBe(12)
    expect(checkin?.ocasiao).toBeUndefined()
    expect(checkin?.outfitId).toBe(outfitId)

    // A restrição de unicidade desapareceu: dois check-ins no mesmo dia.
    await v3.checkins.add({
      date: '2026-07-20',
      outfitId,
      ocasiao: 'desporto',
      criadoEm: new Date('2026-07-20T19:00:00'),
      sugeridos: [],
      weather: { ...meteo, date: '2026-07-20' },
    })
    expect(await v3.checkins.where('date').equals('2026-07-20').count()).toBe(2)

    v3.close()
    await Dexie.delete(NOME)
  })

  it('uma base nova nasce em v5 e reabri-la não mexe no que lá está', async () => {
    await Dexie.delete(NOME)

    const primeira = new GrwmDB(NOME)
    await primeira.open()
    expect(primeira.verno).toBe(5)
    const id = await primeira.checkins.add({
      date: '2026-07-22',
      outfitId: null,
      criadoEm: new Date('2026-07-22T08:00:00'),
      sugeridos: [],
      weather: { ...meteo, date: '2026-07-22' },
    })
    primeira.close()

    const segunda = new GrwmDB(NOME)
    await segunda.open()
    const checkin = await segunda.checkins.get(id)
    expect(checkin?.criadoEm.getHours()).toBe(8) // não foi reescrito às 12h
    segunda.close()
    await Dexie.delete(NOME)
  })
})

// A v4 tira `Peca.cor`. É a primeira migração que APAGA dados em vez de
// preencher defaults, por isso vale a pena provar as duas metades: a cor sai
// mesmo (senão fica um campo fantasma que ninguém lê nem consegue editar, e que
// volta a viajar em cada backup) e mais nada é tocado — em especial o `warmth`,
// que pode ter sido afinado à mão no formulário antigo e só é recalculado
// quando a peça for editada e guardada.
describe('migração v3 → v5', () => {
  const NOME = 'grwm-teste-migracao-v4'
  const V3_CHECKINS = '++id, date, outfitId, criadoEm'

  /** Base tal como ficou depois da v3, com o schema declarado à mão. */
  const abrirV3 = async () => {
    const v3 = new Dexie(NOME)
    v3.version(1).stores(V1_STORES)
    v3.version(2).stores({ pecas: V2_PECAS })
    v3.version(3).stores({ checkins: V3_CHECKINS })
    await v3.open()
    return v3
  }

  it('apaga a cor de todas as peças sem tocar no resto', async () => {
    await Dexie.delete(NOME)

    const v3 = await abrirV3()
    const comCor = (await v3.table('pecas').add({
      foto: new Blob(['x']),
      nome: 'Camisola de lã',
      categoria: 'camisola',
      cor: 'bege',
      tecido: 'lã',
      marca: 'Uniqlo',
      tags: ['Casual'],
      cuidados: { lavagem: '30' },
      // Afinado à mão: a heurística daria 4 para camisola de lã.
      warmth: 2,
      waterproof: false,
      notas: 'a favorita',
      createdAt: new Date('2026-05-02'),
    })) as number
    // Peça que nunca chegou a ter cor preenchida — apagar o que não existe não
    // pode rebentar nem inventar a propriedade.
    const semCor = (await v3.table('pecas').add({
      foto: new Blob(['x']),
      categoria: 'sapatos',
      cor: '',
      tecido: 'couro',
      marca: '',
      tags: [],
      warmth: 2,
      waterproof: true,
      createdAt: new Date('2026-05-03'),
    })) as number
    const outfitId = (await v3.table('outfits').add({
      foto: new Blob(['x']),
      nome: 'sexta-feira',
      pecaIds: [comCor, semCor],
      favorito: true,
      ocasioes: ['formal'],
      createdAt: new Date('2026-05-04'),
    })) as number
    v3.close()

    const v4 = new GrwmDB(NOME)
    await v4.open()
    expect(v4.verno).toBe(5)

    // Nenhuma peça se perdeu pelo caminho.
    expect(await v4.pecas.count()).toBe(2)

    const peca = await v4.pecas.get(comCor)
    // `not.toHaveProperty` e não `toBeUndefined`: a propriedade tem de ter
    // desaparecido do registo, não de ficar lá a valer `undefined`.
    expect(peca).not.toHaveProperty('cor')
    expect(peca?.nome).toBe('Camisola de lã')
    expect(peca?.categoria).toBe('camisola')
    expect(peca?.tecido).toBe('lã')
    expect(peca?.marca).toBe('Uniqlo')
    expect(peca?.tags).toEqual(['Casual'])
    expect(peca?.cuidados).toEqual({ lavagem: '30' })
    expect(peca?.notas).toBe('a favorita')
    expect(peca?.foto).toBeInstanceOf(Blob)
    expect(peca?.createdAt).toBeInstanceOf(Date)
    // O warmth afinado à mão sobrevive à migração: só a edição o recalcula.
    expect(peca?.warmth).toBe(2)

    const outra = await v4.pecas.get(semCor)
    expect(outra).not.toHaveProperty('cor')
    expect(outra?.waterproof).toBe(true)
    expect(outra?.warmth).toBe(2)

    // O que não é peça fica exatamente na mesma.
    const outfit = await v4.outfits.get(outfitId)
    expect(outfit?.ocasioes).toEqual(['formal'])
    expect(outfit?.favorito).toBe(true)
    expect(outfit?.pecaIds).toEqual([comCor, semCor])

    // Os índices da tabela sobreviveram — nenhum deles era a cor.
    expect(await v4.pecas.where('tags').equals('Casual').count()).toBe(1)
    expect(await v4.pecas.where('categoria').equals('sapatos').count()).toBe(1)
    expect(await v4.pecas.where('warmth').equals(2).count()).toBe(2)

    v4.close()
    await Dexie.delete(NOME)
  })

  it('a cor não volta a aparecer ao reabrir a base já migrada', async () => {
    await Dexie.delete(NOME)

    const v3 = await abrirV3()
    const pecaId = (await v3.table('pecas').add({
      foto: new Blob(['x']),
      categoria: 'casaco',
      cor: 'preto',
      tecido: 'ganga',
      marca: 'Levis',
      tags: [],
      warmth: 4,
      waterproof: false,
      createdAt: new Date('2026-05-02'),
    })) as number
    v3.close()

    const primeira = new GrwmDB(NOME)
    await primeira.open()
    expect(await primeira.pecas.get(pecaId)).not.toHaveProperty('cor')
    primeira.close()

    const segunda = new GrwmDB(NOME)
    await segunda.open()
    const peca = await segunda.pecas.get(pecaId)
    expect(peca).not.toHaveProperty('cor')
    expect(peca?.marca).toBe('Levis')
    segunda.close()
    await Dexie.delete(NOME)
  })
})

// A v5 só acrescenta uma tabela: não há migração de dados, e é isso mesmo que
// tem de ficar provado. As peças do guarda-roupa real ficam sem `categoriaId`
// — que já quer dizer "mostra-te pelo rótulo da base" — e ninguém lhes inventa
// uma categoria.
describe('migração v4 → v5', () => {
  const NOME = 'grwm-teste-migracao-v5'
  const V3_CHECKINS = '++id, date, outfitId, criadoEm'

  /** Base tal como ficou depois da v4 (a v4 não mexeu em índices). */
  const abrirV4 = async () => {
    const v4 = new Dexie(NOME)
    v4.version(1).stores(V1_STORES)
    v4.version(2).stores({ pecas: V2_PECAS })
    v4.version(3).stores({ checkins: V3_CHECKINS })
    v4.version(4).stores({})
    await v4.open()
    return v4
  }

  it('acrescenta a tabela de categorias sem tocar nas peças', async () => {
    await Dexie.delete(NOME)

    const v4 = await abrirV4()
    const pecaId = (await v4.table('pecas').add({
      foto: new Blob(['x']),
      nome: 'Camisola de lã',
      categoria: 'camisola',
      tecido: 'lã',
      marca: 'Uniqlo',
      tags: ['Casual'],
      cuidados: { lavagem: '30' },
      warmth: 2,
      waterproof: false,
      createdAt: new Date('2026-05-02'),
    })) as number
    const outfitId = (await v4.table('outfits').add({
      foto: new Blob(['x']),
      nome: 'sexta-feira',
      pecaIds: [pecaId],
      favorito: true,
      ocasioes: ['formal'],
      createdAt: new Date('2026-05-04'),
    })) as number
    v4.close()

    const v5 = new GrwmDB(NOME)
    await v5.open()
    expect(v5.verno).toBe(5)

    // A tabela nova existe e nasce vazia.
    expect(await v5.categorias.count()).toBe(0)

    // A peça fica exatamente como estava — sem `categoriaId` inventado.
    const peca = await v5.pecas.get(pecaId)
    expect(peca).not.toHaveProperty('categoriaId')
    expect(peca?.nome).toBe('Camisola de lã')
    expect(peca?.categoria).toBe('camisola')
    expect(peca?.tags).toEqual(['Casual'])
    expect(peca?.cuidados).toEqual({ lavagem: '30' })
    expect(peca?.warmth).toBe(2)
    expect(peca?.foto).toBeInstanceOf(Blob)
    expect((await v5.outfits.get(outfitId))?.ocasioes).toEqual(['formal'])

    // Os índices antigos sobreviveram e os novos ficam utilizáveis.
    expect(await v5.pecas.where('tags').equals('Casual').count()).toBe(1)
    const polo = await v5.categorias.add({
      nome: 'Polo',
      base: 'tshirt',
      createdAt: new Date('2026-08-02'),
    })
    expect(await v5.categorias.where('base').equals('tshirt').count()).toBe(1)
    expect((await v5.categorias.where('nome').equals('Polo').first())?.id).toBe(
      polo,
    )

    // A ligação peça → categoria escreve-se e lê-se depois da migração.
    await v5.pecas.update(pecaId, { categoriaId: polo })
    expect((await v5.pecas.get(pecaId))?.categoriaId).toBe(polo)

    v5.close()
    await Dexie.delete(NOME)
  })

  it('reabrir a base já em v5 não perde as categorias', async () => {
    await Dexie.delete(NOME)

    const primeira = new GrwmDB(NOME)
    await primeira.open()
    const id = await primeira.categorias.add({
      nome: 'Polo',
      base: 'tshirt',
      createdAt: new Date('2026-08-02'),
    })
    primeira.close()

    const segunda = new GrwmDB(NOME)
    await segunda.open()
    expect((await segunda.categorias.get(id))?.nome).toBe('Polo')
    segunda.close()
    await Dexie.delete(NOME)
  })
})
