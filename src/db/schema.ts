import Dexie, { type EntityTable } from 'dexie'
import { meioDiaLocal } from '../lib/datas'
import type { CategoriaCustom, CheckIn, Outfit, Peca, Viagem } from '../types'

export class GrwmDB extends Dexie {
  pecas!: EntityTable<Peca, 'id'>
  outfits!: EntityTable<Outfit, 'id'>
  viagens!: EntityTable<Viagem, 'id'>
  checkins!: EntityTable<CheckIn, 'id'>
  categorias!: EntityTable<CategoriaCustom, 'id'>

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

    // v4: `Peca.cor` sai do modelo.
    //
    // A cor era só metadados — não entra no motor nem em nenhum cálculo — e
    // preenchê-la à mão não pagava o trabalho. Saiu do formulário, do detalhe,
    // do cartão e da pesquisa; aqui apaga-se dos registos já guardados, para
    // não ficar um campo fantasma que ninguém lê nem consegue editar (e que
    // voltaria a viajar em cada backup exportado).
    //
    // Nenhuma tabela muda de índices: `cor` nunca foi indexada, por isso não
    // há `.stores()` — o schema da v3 herda-se tal e qual.
    //
    // `warmth` NÃO é recalculado aqui de propósito: o valor guardado pode ter
    // sido afinado à mão no formulário antigo, e sobrepô-lo em massa seria
    // deitar fora afinação que o Bruno fez peça a peça. Passa a ser derivado
    // de `categoria`+`tecido` só quando a peça for editada e guardada.
    this.version(4).upgrade(async (tx) => {
      await tx
        .table('pecas')
        .toCollection()
        .modify((peca: Partial<Peca> & { cor?: string }) => {
          delete peca.cor
        })
    })

    // v5: categorias criadas pelo utilizador.
    //
    // Tabela nova e mais nada: **não há migração de dados**. As peças
    // existentes ficam sem `categoriaId`, o que já significa exatamente o que
    // tem de significar — "mostra-te pelo rótulo da base". Inventar-lhes uma
    // categoria do utilizador seria decidir por ele.
    //
    // `nome` é indexado para a procura de duplicados, mas **não é único**: a
    // regra real é "sem duplicados ignorando acentos e maiúsculas" (Polo vs
    // pólo), que um índice do IndexedDB não sabe exprimir — quem a aplica é
    // `nomeDisponivel` (src/lib/categorias.ts). Um `&nome` daria uma falsa
    // sensação de segurança e, pior, faria um restauro rebentar a meio por
    // causa de dois rótulos parecidos.
    //
    // `pecas` NÃO ganha índice em `categoriaId`: o catálogo tem dezenas de
    // peças, filtram-se em memória como as tags, e redeclarar a tabela obriga
    // o Dexie a mexer nos índices do guarda-roupa real sem nada a ganhar.
    this.version(5).stores({
      categorias: '++id, nome, base, createdAt',
    })
  }
}

export const db = new GrwmDB()
