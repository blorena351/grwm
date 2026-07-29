import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { GrwmDB, db } from './schema'
import { checkinsRepo, outfitsRepo, pecasRepo, viagensRepo } from './repo'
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
  cor: 'azul',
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
  ])
})

describe('pecasRepo', () => {
  it('faz add, getById, update e delete', async () => {
    const id = await pecasRepo.add(novaPeca())
    expect((await pecasRepo.getById(id))?.cor).toBe('azul')

    await pecasRepo.update(id, { cor: 'verde', warmth: 5 })
    const atualizada = await pecasRepo.getById(id)
    expect(atualizada?.cor).toBe('verde')
    expect(atualizada?.warmth).toBe(5)

    await pecasRepo.delete(id)
    expect(await pecasRepo.getById(id)).toBeUndefined()
  })

  it('getAll devolve a peça mais recente primeiro', async () => {
    await pecasRepo.add(novaPeca({ cor: 'antiga', createdAt: new Date('2026-01-01') }))
    await pecasRepo.add(novaPeca({ cor: 'nova', createdAt: new Date('2026-07-01') }))

    expect((await pecasRepo.getAll()).map((p) => p.cor)).toEqual(['nova', 'antiga'])
  })
})

describe('pecasRepo — defaults v2', () => {
  it('preenche `tags` quando o chamador não as dá', async () => {
    const { tags: _ignorado, ...semTags } = novaPeca()
    const id = await pecasRepo.add(semTags)
    expect((await pecasRepo.getById(id))?.tags).toEqual([])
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

describe('migração v1 → v3', () => {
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
    expect(v2.verno).toBe(3)

    const peca = await v2.pecas.get(pecaId)
    expect(peca?.tags).toEqual([])
    expect(peca?.nome).toBeUndefined()
    expect(peca?.cor).toBe('azul') // dados v1 intactos
    expect(peca?.marca).toBe('Levis')
    expect(peca?.warmth).toBe(4)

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
describe('migração v2 → v3', () => {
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
    expect(v3.verno).toBe(3)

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

  it('uma base nova nasce em v3 e reabri-la não mexe no que lá está', async () => {
    await Dexie.delete(NOME)

    const primeira = new GrwmDB(NOME)
    await primeira.open()
    expect(primeira.verno).toBe(3)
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
