import type { UpdateSpec } from 'dexie'
import { db } from './schema'
import { meioDiaLocal } from '../lib/datas'
import type { CheckIn, ItemMala, Ocasiao, Outfit, Peca, Viagem } from '../types'

// CRUD simples por entidade. `getAll` devolve sempre por ordem cronológica
// inversa (mais recente primeiro), que é a ordem que as páginas mostram.
// Os campos com default (`tags`, `favorito`, `ocasioes`, `criadoEm`) são
// opcionais em quem insere: o default é aplicado aqui, num só sítio.

export const pecasRepo = {
  add: (peca: Omit<Peca, 'id' | 'tags'> & { tags?: string[] }) =>
    db.pecas.add({ ...peca, tags: peca.tags ?? [] } as Peca),
  update: (id: number, changes: Partial<Peca>) =>
    db.pecas.update(id, changes as UpdateSpec<Peca>),
  delete: (id: number) => db.pecas.delete(id),
  getAll: () => db.pecas.orderBy('createdAt').reverse().toArray(),
  getById: (id: number) => db.pecas.get(id),
}

export const outfitsRepo = {
  add: (
    outfit: Omit<Outfit, 'id' | 'favorito' | 'ocasioes'> & {
      favorito?: boolean
      ocasioes?: Ocasiao[]
    },
  ) =>
    db.outfits.add({
      ...outfit,
      favorito: outfit.favorito ?? false,
      ocasioes: outfit.ocasioes ?? [],
    } as Outfit),
  update: (id: number, changes: Partial<Outfit>) =>
    db.outfits.update(id, changes as UpdateSpec<Outfit>),
  delete: (id: number) => db.outfits.delete(id),
  getAll: () => db.outfits.orderBy('createdAt').reverse().toArray(),
  getById: (id: number) => db.outfits.get(id),

  /** Alterna o favorito e devolve o novo estado. */
  toggleFavorito: (id: number): Promise<boolean> =>
    db.transaction('rw', db.outfits, async () => {
      const outfit = await db.outfits.get(id)
      if (!outfit) throw new Error(`Outfit ${id} não existe`)
      const favorito = !outfit.favorito
      await db.outfits.update(id, { favorito })
      return favorito
    }),
}

export const viagensRepo = {
  add: (viagem: Omit<Viagem, 'id'>) => db.viagens.add(viagem as Viagem),
  update: (id: number, changes: Partial<Viagem>) =>
    db.viagens.update(id, changes as UpdateSpec<Viagem>),
  delete: (id: number) => db.viagens.delete(id),
  getAll: () => db.viagens.orderBy('dataInicio').reverse().toArray(),
  getById: (id: number) => db.viagens.get(id),

  /** Substitui a checklist de mala da viagem. */
  updateMala: (id: number, mala: ItemMala[]) =>
    db.viagens.update(id, { mala }),
}

/**
 * Instante de um check-in. `criadoEm` existe em tudo o que passou pela
 * migração v3, mas um restauro de um backup antigo pode trazer registos sem
 * ele — aí vale o meio-dia da data, para o check-in não desaparecer da
 * ordenação.
 */
const instante = (c: CheckIn): number =>
  c.criadoEm instanceof Date ? c.criadoEm.getTime() : meioDiaLocal(c.date).getTime()

// Vários check-ins por dia (v3): a chave de ordenação é `criadoEm`, não a
// data. A ordenação é feita em memória (e não com `orderBy`) porque o Dexie
// deixa de fora os registos sem a chave indexada — e perder um check-in do
// histórico é pior do que ordená-los todos em JS: são poucos.
export const checkinsRepo = {
  /** Insere sempre um check-in novo — nunca substitui o do mesmo dia. */
  adicionar: (
    checkin: Omit<CheckIn, 'id' | 'criadoEm'> & { criadoEm?: Date },
  ) =>
    db.checkins.add({
      ...checkin,
      criadoEm: checkin.criadoEm ?? new Date(),
    } as CheckIn),
  remover: (id: number) => db.checkins.delete(id),
  update: (id: number, changes: Partial<CheckIn>) =>
    db.checkins.update(id, changes as UpdateSpec<CheckIn>),
  getById: (id: number) => db.checkins.get(id),

  /** Histórico do mais recente para o mais antigo (o motor conta com isso). */
  getAll: async (): Promise<CheckIn[]> =>
    (await db.checkins.toArray()).sort((a, b) => instante(b) - instante(a)),

  /** Todos os check-ins de um dia, por ordem cronológica (o primeiro que
      vestiu primeiro). */
  getByDate: async (date: string): Promise<CheckIn[]> =>
    (await db.checkins.where('date').equals(date).toArray()).sort(
      (a, b) => instante(a) - instante(b),
    ),
}
