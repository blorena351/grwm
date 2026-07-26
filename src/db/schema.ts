import Dexie, { type EntityTable } from 'dexie'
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
  }
}

export const db = new GrwmDB()
