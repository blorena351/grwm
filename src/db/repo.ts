import type { UpdateSpec } from 'dexie'
import { db } from './schema'
import { meioDiaLocal } from '../lib/datas'
import type {
  CategoriaCustom,
  CheckIn,
  ItemMala,
  Ocasiao,
  Outfit,
  Peca,
  Viagem,
} from '../types'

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

// Categorias criadas pelo utilizador (v5). A verificação de nome duplicado
// vive em `nomeDisponivel` (src/lib/categorias.ts) e faz-se antes de chamar
// `add` — aqui só se escreve.
export const categoriasRepo = {
  add: (
    categoria: Omit<CategoriaCustom, 'id' | 'createdAt'> & { createdAt?: Date },
  ) =>
    db.categorias.add({
      ...categoria,
      createdAt: categoria.createdAt ?? new Date(),
    } as CategoriaCustom),
  update: (id: number, changes: Partial<CategoriaCustom>) =>
    db.categorias.update(id, changes as UpdateSpec<CategoriaCustom>),
  getById: (id: number) => db.categorias.get(id),

  /** Por ordem de criação (a mais antiga primeiro) — ao contrário das outras
      tabelas, que mostram o mais recente no topo. Aqui não é um feed: é uma
      lista de rótulos, e a ordem só tem de ser estável. */
  getAll: () => db.categorias.orderBy('createdAt').toArray(),

  /**
   * Apaga a categoria e **limpa o `categoriaId` das peças que a usavam** —
   * elas voltam a mostrar-se pelo rótulo da base. Nunca se apaga uma peça por
   * causa de uma etiqueta: o utilizador está a desfazer-se de um nome, não de
   * roupa.
   *
   * As duas escritas vão na mesma transação, senão uma falha a meio deixava
   * peças a apontar para uma categoria que já não existe.
   */
  remover: (id: number) =>
    db.transaction('rw', db.categorias, db.pecas, async () => {
      await db.pecas
        .filter((peca) => peca.categoriaId === id)
        .modify((peca) => {
          delete peca.categoriaId
        })
      await db.categorias.delete(id)
    }),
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
