import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/schema'
import {
  ErroBackup,
  VERSAO_BACKUP,
  blobParaDataUrl,
  contagensAtuais,
  dataUrlParaBlob,
  exportarTudo,
  formatarBytes,
  importarTudo,
  nomeDoFicheiro,
  resumoDoBackup,
} from './backup'
import type { Backup } from './backup'
import type { CategoriaCustom, CheckIn, Outfit, Peca, Viagem } from '../types'

/** Bytes reconhecíveis (cabeçalho JPEG + lixo) para provar que a foto
    atravessa o base64 sem se alterar. */
const BYTES_FOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0xff])
const foto = () => new Blob([BYTES_FOTO], { type: 'image/jpeg' })

const bytesDe = async (blob: Blob) => [
  ...new Uint8Array(await blob.arrayBuffer()),
]

const textoDe = async (blob: Blob) =>
  new TextDecoder().decode(new Uint8Array(await bytesDe(blob)))

const peca = (over: Partial<Peca> = {}): Peca => ({
  foto: foto(),
  nome: 'Camisola de lã',
  categoria: 'camisola',
  tecido: 'lã',
  marca: 'Uniqlo',
  tags: ['Casual'],
  cuidados: { lavagem: '30', ferro: 'baixa', limpezaSeco: 'nao' },
  warmth: 4,
  waterproof: false,
  createdAt: new Date('2026-07-20T10:00:00.000Z'),
  ...over,
})

const outfit = (over: Partial<Outfit> = {}): Outfit => ({
  foto: foto(),
  nome: 'Sexta-feira',
  pecaIds: [],
  favorito: true,
  ocasioes: ['formal'],
  createdAt: new Date('2026-07-21T10:00:00.000Z'),
  ...over,
})

const viagem = (over: Partial<Viagem> = {}): Viagem => ({
  destino: { nome: 'Berlim', lat: 52.52, lon: 13.4, pais: 'Alemanha' },
  dataInicio: '2026-08-01',
  dataFim: '2026-08-05',
  mala: [{ pecaId: 1, feito: true }],
  createdAt: new Date('2026-07-22T10:00:00.000Z'),
  ...over,
})

const checkin = (over: Partial<CheckIn> = {}): CheckIn => ({
  date: '2026-07-26',
  outfitId: null,
  ocasiao: 'desporto',
  criadoEm: new Date('2026-07-26T07:30:00.000Z'),
  sugeridos: [1],
  weather: {
    date: '2026-07-26',
    tMin: 12,
    tMax: 20,
    apparentMin: 11,
    apparentMax: 19,
    precipProb: 10,
    windMax: 8,
    weatherCode: 1,
  },
  ...over,
})

const categoriaCustom = (
  over: Partial<CategoriaCustom> = {},
): CategoriaCustom => ({
  nome: 'Gola alta',
  base: 'camisola',
  createdAt: new Date('2026-07-19T10:00:00.000Z'),
  ...over,
})

/** Semeia um catálogo pequeno mas ligado: o outfit aponta para a peça, a
    viagem tem essa peça na mala e a peça está numa categoria do utilizador. */
async function semear() {
  const categoriaId = await db.categorias.add(categoriaCustom())
  const pecaId = await db.pecas.add(peca({ categoriaId }))
  const outfitId = await db.outfits.add(outfit({ pecaIds: [pecaId] }))
  await db.viagens.add(viagem({ mala: [{ pecaId, feito: true }] }))
  await db.checkins.add(checkin({ outfitId }))
  return { pecaId, outfitId, categoriaId }
}

const ficheiroJSON = (conteudo: unknown) =>
  new Blob([typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo)], {
    type: 'application/json',
  })

const lerJSON = async (ficheiro: Blob): Promise<Backup> =>
  JSON.parse(await textoDe(ficheiro))

beforeEach(async () => {
  await Promise.all([
    db.pecas.clear(),
    db.outfits.clear(),
    db.viagens.clear(),
    db.checkins.clear(),
    db.categorias.clear(),
  ])
})

describe('serialização de fotos', () => {
  it('preserva os bytes num round-trip Blob → data URL → Blob', async () => {
    const url = await blobParaDataUrl(foto())
    expect(url.startsWith('data:image/jpeg;base64,')).toBe(true)

    const volta = dataUrlParaBlob(url)
    expect(volta.type).toBe('image/jpeg')
    expect(await bytesDe(volta)).toEqual([...BYTES_FOTO])
  })

  it('aguenta fotos grandes (o base64 vai por blocos)', async () => {
    const grande = new Uint8Array(200_000).map((_, i) => i % 256)
    const volta = dataUrlParaBlob(
      await blobParaDataUrl(new Blob([grande], { type: 'image/jpeg' })),
    )
    expect(await bytesDe(volta)).toEqual([...grande])
  })

  it('rejeita uma foto que não seja data URL', () => {
    expect(() => dataUrlParaBlob('não é uma foto')).toThrow(ErroBackup)
    expect(() => dataUrlParaBlob(undefined)).toThrow(ErroBackup)
  })
})

describe('exportarTudo', () => {
  it('escreve o cabeçalho do formato e as fotos em base64', async () => {
    await semear()
    const backup = await lerJSON(await exportarTudo())

    expect(backup.versao).toBe(VERSAO_BACKUP)
    expect(backup.schemaDexie).toBe(db.verno)
    expect(Number.isNaN(Date.parse(backup.exportadoEm))).toBe(false)
    expect(backup.dados.pecas).toHaveLength(1)
    expect(backup.dados.pecas[0].foto).toMatch(/^data:image\/jpeg;base64,/)
    expect(backup.dados.outfits[0].foto).toMatch(/^data:image\/jpeg;base64,/)
    // Datas viajam em ISO (JSON não tem tipo data).
    expect(backup.dados.pecas[0].createdAt).toBe('2026-07-20T10:00:00.000Z')
  })

  it('exporta uma base vazia sem se queixar', async () => {
    const backup = await lerJSON(await exportarTudo())
    expect(backup.dados).toEqual({
      pecas: [],
      outfits: [],
      viagens: [],
      checkins: [],
      categorias: [],
    })
  })
})

describe('round-trip exportar → importar', () => {
  it('devolve os dados iguais, fotos incluídas', async () => {
    const { pecaId, outfitId, categoriaId } = await semear()
    const ficheiro = await exportarTudo()

    // Apagar tudo simula o dispositivo novo (ou o browser limpo).
    await Promise.all([
      db.pecas.clear(),
      db.outfits.clear(),
      db.viagens.clear(),
      db.checkins.clear(),
    ])
    expect(await contagensAtuais()).toEqual({
      pecas: 0,
      outfits: 0,
      viagens: 0,
      checkins: 0,
    })

    const resumo = await importarTudo(ficheiro)
    expect(resumo).toMatchObject({ pecas: 1, outfits: 1, viagens: 1, checkins: 1 })

    const restaurada = await db.pecas.get(pecaId)
    expect(restaurada).toBeDefined()
    expect(restaurada?.nome).toBe('Camisola de lã')
    expect(restaurada?.tags).toEqual(['Casual'])
    // Os símbolos da etiqueta viajam no ficheiro como qualquer outro campo —
    // são texto, não precisam de conversão, mas se alguém partir isso a peça
    // volta sem os cuidados e ninguém dá por ela.
    expect(restaurada?.cuidados).toEqual({
      lavagem: '30',
      ferro: 'baixa',
      limpezaSeco: 'nao',
    })
    expect(restaurada?.warmth).toBe(4)
    expect(restaurada?.createdAt).toBeInstanceOf(Date)
    expect(restaurada?.createdAt.toISOString()).toBe('2026-07-20T10:00:00.000Z')

    // A prova que interessa: a foto volta byte a byte.
    expect(restaurada?.foto).toBeInstanceOf(Blob)
    expect(restaurada?.foto.type).toBe('image/jpeg')
    expect(await bytesDe(restaurada!.foto)).toEqual([...BYTES_FOTO])

    // Os ids são preservados, senão as ligações partiam-se.
    const outfitRestaurado = await db.outfits.get(outfitId)
    expect(outfitRestaurado?.pecaIds).toEqual([pecaId])
    expect(outfitRestaurado?.favorito).toBe(true)
    expect(outfitRestaurado?.ocasioes).toEqual(['formal'])
    expect(await bytesDe(outfitRestaurado!.foto)).toEqual([...BYTES_FOTO])

    const viagemRestaurada = (await db.viagens.toArray())[0]
    expect(viagemRestaurada.destino.nome).toBe('Berlim')
    expect(viagemRestaurada.mala).toEqual([{ pecaId, feito: true }])

    const checkinRestaurado = (await db.checkins.toArray())[0]
    expect(checkinRestaurado.outfitId).toBe(outfitId)
    expect(checkinRestaurado.weather.tMax).toBe(20)
    // Campos v3: a ocasião e o instante têm de sobreviver ao round-trip, e
    // `criadoEm` volta como Date (em JSON era texto).
    expect(checkinRestaurado.ocasiao).toBe('desporto')
    expect(checkinRestaurado.criadoEm).toBeInstanceOf(Date)
    expect(checkinRestaurado.criadoEm.toISOString()).toBe(
      '2026-07-26T07:30:00.000Z',
    )

    // Campos v5: sem a tabela de categorias no ficheiro, restaurar num
    // telemóvel novo devolvia todas as peças aos rótulos base — e o utilizador
    // via o guarda-roupa renomeado sem perceber porquê.
    const categoriaRestaurada = await db.categorias.get(categoriaId)
    expect(categoriaRestaurada?.nome).toBe('Gola alta')
    expect(categoriaRestaurada?.base).toBe('camisola')
    expect(categoriaRestaurada?.createdAt).toBeInstanceOf(Date)
    expect(categoriaRestaurada?.createdAt.toISOString()).toBe(
      '2026-07-19T10:00:00.000Z',
    )
    // O id é preservado, senão a ligação da peça apontava para o vazio.
    expect(restaurada?.categoriaId).toBe(categoriaId)
  })

  it('deixa sem cuidados a peça que os não tem', async () => {
    // `cuidados` é opcional e não indexado: as peças antigas atravessam o
    // backup sem ele, e ninguém lhes inventa uns.
    const id = await db.pecas.add(peca({ cuidados: undefined }))
    const ficheiro = await exportarTudo()
    await db.pecas.clear()
    await importarTudo(ficheiro)

    const restaurada = await db.pecas.get(id)
    expect(restaurada).toBeDefined()
    expect(restaurada?.cuidados).toBeUndefined()
  })

  it('guarda os vários check-ins do mesmo dia', async () => {
    await db.checkins.add(
      checkin({ ocasiao: 'desporto', criadoEm: new Date('2026-07-26T07:30:00.000Z') }),
    )
    await db.checkins.add(
      checkin({ ocasiao: 'formal', criadoEm: new Date('2026-07-26T12:15:00.000Z') }),
    )
    const ficheiro = await exportarTudo()
    await db.checkins.clear()

    await importarTudo(ficheiro)
    const restaurados = await db.checkins.toArray()
    expect(restaurados).toHaveLength(2)
    expect(restaurados.map((c) => c.ocasiao).sort()).toEqual([
      'desporto',
      'formal',
    ])
  })

  it('substitui o que lá estava — não junta', async () => {
    await semear()
    const ficheiro = await exportarTudo()

    // Estado diferente no "outro dispositivo".
    await db.pecas.clear()
    await db.pecas.add(peca({ nome: 'Peça só deste telemóvel' }))
    await db.pecas.add(peca({ nome: 'Outra qualquer' }))
    expect(await db.pecas.count()).toBe(2)

    await importarTudo(ficheiro)

    const nomes = (await db.pecas.toArray()).map((p) => p.nome)
    expect(nomes).toEqual(['Camisola de lã'])
  })

  it('a base continua a aceitar peças novas depois do restauro', async () => {
    await semear()
    const ficheiro = await exportarTudo()
    await db.pecas.clear()
    await importarTudo(ficheiro)

    const novoId = await db.pecas.add(peca({ nome: 'Comprada hoje' }))
    expect(await db.pecas.count()).toBe(2)
    expect((await db.pecas.get(novoId))?.nome).toBe('Comprada hoje')
  })
})

// Um ficheiro exportado antes da v3 não tem `ocasioes` nem `criadoEm`. Tem de
// continuar a ser restaurável: o Bruno guardou backups com o formato antigo.
describe('ficheiro anterior à v3', () => {
  it('dá os defaults da v3 aos outfits e check-ins que não os têm', async () => {
    const ficheiroV2 = ficheiroJSON({
      versao: VERSAO_BACKUP,
      schemaDexie: 2,
      exportadoEm: '2026-07-01T10:00:00.000Z',
      dados: {
        pecas: [],
        outfits: [
          {
            id: 3,
            foto: await blobParaDataUrl(foto()),
            nome: 'Sexta-feira',
            pecaIds: [],
            favorito: false,
            createdAt: '2026-07-21T10:00:00.000Z',
          },
        ],
        viagens: [],
        checkins: [
          {
            id: 9,
            date: '2026-07-26',
            outfitId: 3,
            sugeridos: [3],
            weather: checkin().weather,
          },
        ],
      },
    })

    await importarTudo(ficheiroV2)

    // Vazio = serve para todas as ocasiões (senão o outfit desaparecia).
    expect((await db.outfits.get(3))?.ocasioes).toEqual([])

    const restaurado = await db.checkins.get(9)
    expect(restaurado?.criadoEm).toBeInstanceOf(Date)
    // Meio-dia local do dia — o mesmo critério da migração do schema.
    expect(restaurado?.criadoEm.getHours()).toBe(12)
    expect(restaurado?.criadoEm.getDate()).toBe(26)
    // A ocasião não se inventa: não sabemos qual era.
    expect(restaurado?.ocasiao).toBeUndefined()
  })
})

describe('ficheiro anterior à v4', () => {
  it('não repõe a cor que a migração v4 apagou', async () => {
    // O restauro escreve com `bulkAdd` e não passa pelas migrações do schema:
    // sem o filtro em `importarTudo`, um ficheiro exportado antes da v4 repunha
    // o campo que a v4 tinha ido apagar — e o fantasma voltava a cada backup.
    const ficheiroV3 = ficheiroJSON({
      versao: VERSAO_BACKUP,
      schemaDexie: 3,
      exportadoEm: '2026-07-01T10:00:00.000Z',
      dados: {
        pecas: [
          {
            id: 7,
            foto: await blobParaDataUrl(foto()),
            nome: 'Camisola de lã',
            categoria: 'camisola',
            cor: 'Bege',
            tecido: 'lã',
            marca: 'Uniqlo',
            tags: ['Casual'],
            warmth: 4,
            waterproof: false,
            createdAt: '2026-07-20T10:00:00.000Z',
          },
        ],
        outfits: [],
        viagens: [],
        checkins: [],
      },
    })

    await importarTudo(ficheiroV3)

    const restaurada = await db.pecas.get(7)
    expect(restaurada).not.toHaveProperty('cor')
    // O resto do ficheiro entra intacto — em especial o warmth, que continua a
    // ser o input meteorológico do motor.
    expect(restaurada?.nome).toBe('Camisola de lã')
    expect(restaurada?.marca).toBe('Uniqlo')
    expect(restaurada?.tecido).toBe('lã')
    expect(restaurada?.tags).toEqual(['Casual'])
    expect(restaurada?.warmth).toBe(4)
    expect(restaurada?.foto).toBeInstanceOf(Blob)
  })
})

describe('ficheiro anterior à v5', () => {
  it('restaura-se sem a lista de categorias — as peças ficam pela base', async () => {
    // Os backups que o Bruno já tem guardados não têm `categorias`. Exigi-la
    // tornaria esses ficheiros irrecuperáveis.
    const ficheiroV4 = ficheiroJSON({
      versao: VERSAO_BACKUP,
      schemaDexie: 4,
      exportadoEm: '2026-07-01T10:00:00.000Z',
      dados: {
        pecas: [
          {
            id: 7,
            foto: await blobParaDataUrl(foto()),
            nome: 'Camisola de lã',
            categoria: 'camisola',
            tecido: 'lã',
            marca: 'Uniqlo',
            tags: ['Casual'],
            warmth: 4,
            waterproof: false,
            createdAt: '2026-07-20T10:00:00.000Z',
          },
        ],
        outfits: [],
        viagens: [],
        checkins: [],
      },
    })

    await importarTudo(ficheiroV4)

    const restaurada = await db.pecas.get(7)
    expect(restaurada?.nome).toBe('Camisola de lã')
    // Sem `categoriaId` — que já quer dizer "mostra-te pelo rótulo da base".
    expect(restaurada).not.toHaveProperty('categoriaId')
    expect(await db.categorias.count()).toBe(0)
  })

  it('substitui as categorias em vez de as juntar', async () => {
    await semear()
    const ficheiro = await exportarTudo()

    // Estado diferente no "outro dispositivo".
    await db.categorias.clear()
    await db.categorias.add(categoriaCustom({ nome: 'Polo', base: 'tshirt' }))
    await db.categorias.add(categoriaCustom({ nome: 'Gabardina', base: 'casaco' }))

    await importarTudo(ficheiro)

    expect((await db.categorias.toArray()).map((c) => c.nome)).toEqual([
      'Gola alta',
    ])
  })
})

describe('resumoDoBackup', () => {
  it('conta o que o ficheiro traz sem tocar na base', async () => {
    await semear()
    await db.pecas.add(peca({ nome: 'Segunda peça' }))
    const ficheiro = await exportarTudo()

    const antes = await contagensAtuais()
    const resumo = await resumoDoBackup(ficheiro)

    expect(resumo.pecas).toBe(2)
    expect(resumo.outfits).toBe(1)
    expect(resumo.viagens).toBe(1)
    expect(resumo.checkins).toBe(1)
    expect(Number.isNaN(Date.parse(resumo.exportadoEm))).toBe(false)

    // Nada mudou: nem contagens nem conteúdo.
    expect(await contagensAtuais()).toEqual(antes)
    const pecas = await db.pecas.toArray()
    expect(pecas.map((p) => p.nome)).toEqual(['Camisola de lã', 'Segunda peça'])
    expect(await bytesDe(pecas[0].foto)).toEqual([...BYTES_FOTO])
  })
})

describe('ficheiros que não servem', () => {
  const casos: [string, Blob, RegExp][] = [
    ['ficheiro vazio', ficheiroJSON('   '), /vazio/i],
    ['não é JSON', ficheiroJSON('isto é uma foto, não um backup'), /não é JSON/i],
    ['JSON de outra coisa', ficheiroJSON({ qualquer: 'coisa' }), /não é um backup/i],
    ['JSON que não é objeto', ficheiroJSON('[1, 2, 3]'), /não é um backup/i],
    [
      'versão desconhecida',
      ficheiroJSON({ versao: 99, dados: { pecas: [], outfits: [], viagens: [], checkins: [] } }),
      /versão 99/i,
    ],
    [
      'tabela em falta',
      ficheiroJSON({ versao: 1, dados: { pecas: [], outfits: [], viagens: [] } }),
      /check-ins/i,
    ],
    [
      'lista com lixo dentro',
      ficheiroJSON({
        versao: 1,
        dados: { pecas: ['?'], outfits: [], viagens: [], checkins: [] },
      }),
      /peças/i,
    ],
  ]

  it.each(casos)('rejeita %s com erro em português', async (_nome, ficheiro, padrao) => {
    await expect(resumoDoBackup(ficheiro)).rejects.toThrow(ErroBackup)
    await expect(resumoDoBackup(ficheiro)).rejects.toThrow(padrao)
    await expect(importarTudo(ficheiro)).rejects.toThrow(ErroBackup)
  })

  it('não apaga nada quando o ficheiro é inválido', async () => {
    await semear()
    const antes = await contagensAtuais()

    await expect(importarTudo(ficheiroJSON('lixo'))).rejects.toThrow(ErroBackup)
    await expect(
      importarTudo(
        ficheiroJSON({
          versao: 1,
          dados: {
            pecas: [{ nome: 'sem foto', createdAt: '2026-01-01' }],
            outfits: [],
            viagens: [],
            checkins: [],
          },
        }),
      ),
    ).rejects.toThrow(ErroBackup)

    expect(await contagensAtuais()).toEqual(antes)
  })
})

describe('nomeDoFicheiro', () => {
  it('usa a data local no nome', () => {
    expect(nomeDoFicheiro(new Date(2026, 6, 5))).toBe('grwm-backup-2026-07-05.json')
  })
})

describe('formatarBytes', () => {
  it.each([
    [0, '0 B'],
    [512, '512 B'],
    [2048, '2 KB'],
    [1024 * 1024 * 1.25, '1,3 MB'],
    [1024 * 1024 * 1024 * 1.5, '1,5 GB'],
    [-1, '—'],
  ])('%i → %s', (bytes, esperado) => {
    expect(formatarBytes(bytes)).toBe(esperado)
  })
})
