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
  it('encontra um check-in pela data', async () => {
    await checkinsRepo.add(novoCheckIn({ date: '2026-07-26' }))
    expect((await checkinsRepo.getByDate('2026-07-26'))?.date).toBe('2026-07-26')
    expect(await checkinsRepo.getByDate('2026-07-27')).toBeUndefined()
  })

  it('upsert cria quando o dia não existe', async () => {
    const id = await checkinsRepo.upsert(novoCheckIn({ outfitId: 7 }))
    expect((await checkinsRepo.getById(id))?.outfitId).toBe(7)
    expect(await db.checkins.count()).toBe(1)
  })

  it('upsert substitui o check-in do mesmo dia sem duplicar', async () => {
    const primeiro = await checkinsRepo.upsert(
      novoCheckIn({ outfitId: 7, sugeridos: [7, 8] }),
    )
    const segundo = await checkinsRepo.upsert(
      novoCheckIn({ outfitId: 9, sugeridos: [9] }),
    )

    expect(segundo).toBe(primeiro)
    expect(await db.checkins.count()).toBe(1)
    const atual = await checkinsRepo.getByDate('2026-07-26')
    expect(atual?.outfitId).toBe(9)
    expect(atual?.sugeridos).toEqual([9])
  })

  it('rejeita dois check-ins com a mesma data (índice único)', async () => {
    await checkinsRepo.add(novoCheckIn())
    await expect(checkinsRepo.add(novoCheckIn())).rejects.toThrow()
  })

  it('getAll devolve por data descendente', async () => {
    await checkinsRepo.add(novoCheckIn({ date: '2026-07-24' }))
    await checkinsRepo.add(novoCheckIn({ date: '2026-07-26' }))
    await checkinsRepo.add(novoCheckIn({ date: '2026-07-25' }))

    expect((await checkinsRepo.getAll()).map((c) => c.date)).toEqual([
      '2026-07-26',
      '2026-07-25',
      '2026-07-24',
    ])
  })
})

// A migração é a parte arriscada da v2: o guarda-roupa real do Bruno já vive
// numa base v1. Aqui simula-se essa base e abre-se com o schema v2.
describe('migração v1 → v2', () => {
  const NOME = 'grwm-teste-migracao'

  const V1_STORES = {
    pecas: '++id, categoria, warmth, waterproof, createdAt',
    outfits: '++id, nome, createdAt',
    viagens: '++id, dataInicio, dataFim, createdAt',
    checkins: '++id, &date, outfitId',
  }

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
    v1.close()

    // 2. Abrir a mesma base com o schema atual dispara o upgrade.
    const v2 = new GrwmDB(NOME)
    await v2.open()
    expect(v2.verno).toBe(2)

    const peca = await v2.pecas.get(pecaId)
    expect(peca?.tags).toEqual([])
    expect(peca?.nome).toBeUndefined()
    expect(peca?.cor).toBe('azul') // dados v1 intactos
    expect(peca?.marca).toBe('Levis')
    expect(peca?.warmth).toBe(4)

    const outfit = await v2.outfits.get(outfitId)
    expect(outfit?.favorito).toBe(false)
    expect(outfit?.nome).toBe('sexta-feira')
    expect(outfit?.pecaIds).toEqual([pecaId])

    const viagem = await v2.viagens.get(viagemId)
    expect(viagem?.mala).toBeUndefined()
    expect(viagem?.destino.nome).toBe('Berlim')
    expect(viagem?.dataInicio).toBe('2026-03-02')

    // 3. O índice novo `*tags` fica utilizável depois da migração.
    await v2.pecas.update(pecaId, { tags: ['Casual', 'Trabalho'] })
    expect(await v2.pecas.where('tags').equals('Trabalho').count()).toBe(1)

    v2.close()
    await Dexie.delete(NOME)
  })
})
