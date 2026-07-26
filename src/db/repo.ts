import type { UpdateSpec } from 'dexie'
import { db } from './schema'
import type { CheckIn, ItemMala, Outfit, Peca, Viagem } from '../types'

// CRUD simples por entidade. `getAll` devolve sempre por ordem cronológica
// inversa (mais recente primeiro), que é a ordem que as páginas mostram.
// Os campos v2 com default (`tags`, `favorito`) são opcionais no `add`: o
// default é aplicado aqui, num só sítio.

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
  add: (outfit: Omit<Outfit, 'id' | 'favorito'> & { favorito?: boolean }) =>
    db.outfits.add({ ...outfit, favorito: outfit.favorito ?? false } as Outfit),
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

export const checkinsRepo = {
  add: (checkin: Omit<CheckIn, 'id'>) => db.checkins.add(checkin as CheckIn),
  update: (id: number, changes: Partial<CheckIn>) =>
    db.checkins.update(id, changes as UpdateSpec<CheckIn>),
  delete: (id: number) => db.checkins.delete(id),
  getAll: () => db.checkins.orderBy('date').reverse().toArray(),
  getById: (id: number) => db.checkins.get(id),
  getByDate: (date: string) => db.checkins.where('date').equals(date).first(),

  /** Cria ou substitui o check-in de um dia (`date` é único). */
  upsert: (checkin: Omit<CheckIn, 'id'>): Promise<number> =>
    db.transaction('rw', db.checkins, async () => {
      const existente = await db.checkins
        .where('date')
        .equals(checkin.date)
        .first()
      if (existente?.id !== undefined) {
        await db.checkins.update(existente.id, checkin as UpdateSpec<CheckIn>)
        return existente.id
      }
      return db.checkins.add(checkin as CheckIn)
    }),
}
