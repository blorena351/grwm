import Dexie, { type EntityTable } from 'dexie'
import { meioDiaLocal } from '../lib/datas'
import type { CheckIn, Outfit, Peca, Viagem } from '../types'

export class GrwmDB extends Dexie {
  pecas!: EntityTable<Peca, 'id'>
  outfits!: EntityTable<Outfit, 'id'>
  viagens!: EntityTable<Viagem, 'id'>
  checkins!: EntityTable<CheckIn, 'id'>

  constructor(name = 'grwm') {
    super(name)
    this.version(1).stores({
      pecas: '++id, categoria, warmth, waterproof, createdAt',
      outfits: '++id, nome, createdAt',
      viagens: '++id, dataInicio, dataFim, createdAt',
      checkins: '++id, &date, outfitId',
    })

    // v2: `Peca.nome`, `Peca.tags`, `Outfit.favorito`, `Viagem.mala`.
    // `*tags` é multiEntry (filtro por tag no catálogo). `favorito` não é
    // indexável — o IndexedDB não aceita booleanos como chave.
    this.version(2)
      .stores({
        pecas: '++id, categoria, warmth, waterproof, createdAt, *tags',
      })
      .upgrade(async (tx) => {
        // Os dados existentes têm de sobreviver: só se preenchem defaults.
        await tx
          .table('pecas')
          .toCollection()
          .modify((peca: Partial<Peca>) => {
            if (!Array.isArray(peca.tags)) peca.tags = []
          })
        await tx
          .table('outfits')
          .toCollection()
          .modify((outfit: Partial<Outfit>) => {
            if (typeof outfit.favorito !== 'boolean') outfit.favorito = false
          })
        // `Viagem.mala` é opcional: ausente = ainda sem checklist montada.
      })

    // v3: ocasiões e vários check-ins por dia.
    //
    // `&date` (único) sai: o utilizador veste-se mais do que uma vez por dia.
    // Redeclarar a tabela sem o `&` faz o Dexie apagar e recriar o índice —
    // os registos ficam intactos, só a restrição desaparece. `criadoEm` entra
    // como índice porque é a nova ordem natural dos check-ins.
    //
    // `outfits` NÃO ganha `*ocasioes`: a filtragem é `outfitsParaOcasiao`
    // (src/lib/ocasioes.ts), e a regra "array vazio = serve para todas" não é
    // exprimível num índice multiEntry — arrays vazios não têm entradas nele.
    this.version(3)
      .stores({
        checkins: '++id, date, outfitId, criadoEm',
      })
      .upgrade(async (tx) => {
        await tx
          .table('outfits')
          .toCollection()
          .modify((outfit: Partial<Outfit>) => {
            if (!Array.isArray(outfit.ocasioes)) outfit.ocasioes = []
          })
        await tx
          .table('checkins')
          .toCollection()
          .modify((checkin: Partial<CheckIn>) => {
            // A hora real perdeu-se (nunca foi guardada): meio-dia local é o
            // instante honesto. `ocasiao` fica ausente de propósito — não
            // sabemos qual era e inventá-la seria mentir sobre o histórico.
            if (!(checkin.criadoEm instanceof Date) && checkin.date) {
              checkin.criadoEm = meioDiaLocal(checkin.date)
            }
          })
      })
  }
}

export const db = new GrwmDB()
