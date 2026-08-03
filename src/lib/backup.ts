/**
 * Cópia de segurança do catálogo.
 *
 * A app não tem servidor: tudo (incluindo as fotos) vive no IndexedDB deste
 * browser. Limpar os dados do site, o Safari despejar o storage ou perder o
 * telemóvel apaga o guarda-roupa. O backup é um ficheiro JSON único que o
 * utilizador guarda onde quiser.
 *
 * Formato (ver ARCHITECTURE.md → "Cópia de segurança"):
 *
 *     { versao: 1, schemaDexie: 5, exportadoEm: ISO, dados: { pecas, outfits,
 *       viagens, checkins, categorias } }
 *
 * As fotos são Blobs; em JSON viajam como data URL base64. As datas viajam
 * como ISO e voltam a ser `Date` no restauro.
 *
 * O formato do ficheiro continua na versão 1: os campos da v3 (`ocasioes`,
 * `criadoEm`) são acrescentos, e um ficheiro exportado antes deles ainda serve
 * — no restauro ganham os mesmos defaults da migração do schema. O mesmo vale
 * para a lista `categorias` da v5: um ficheiro sem ela restaura-se na mesma
 * (fica sem categorias do utilizador, e as peças mostram-se pela base).
 *
 * Restaurar **substitui** — não junta. Ver ARCHITECTURE.md para o porquê.
 */
import { db } from '../db/schema'
import { meioDiaLocal } from './datas'
import type { CategoriaCustom, CheckIn, Outfit, Peca, Viagem } from '../types'

/** Versão do formato do ficheiro (não confundir com a versão do schema
    Dexie, que também vai no ficheiro a título informativo). */
export const VERSAO_BACKUP = 1

export interface Contagens {
  pecas: number
  outfits: number
  viagens: number
  checkins: number
}

export interface ResumoBackup extends Contagens {
  /** Data de exportação, em ISO, tal como está no ficheiro. */
  exportadoEm: string
}

/** Erro com mensagem já escrita em português, pronta a mostrar ao utilizador. */
export class ErroBackup extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'ErroBackup'
  }
}

// --- formato do ficheiro -----------------------------------------------------

type PecaJSON = Omit<Peca, 'foto' | 'createdAt'> & {
  foto: string
  createdAt: string
}
type OutfitJSON = Omit<Outfit, 'foto' | 'createdAt' | 'ocasioes'> & {
  foto: string
  createdAt: string
  ocasioes?: Outfit['ocasioes'] // ausente nos ficheiros anteriores à v3
}
type ViagemJSON = Omit<Viagem, 'createdAt'> & { createdAt: string }
type CheckInJSON = Omit<CheckIn, 'criadoEm'> & {
  criadoEm?: string // ausente nos ficheiros anteriores à v3
}
type CategoriaJSON = Omit<CategoriaCustom, 'createdAt'> & { createdAt: string }

export interface Backup {
  versao: number
  schemaDexie: number
  exportadoEm: string
  dados: {
    pecas: PecaJSON[]
    outfits: OutfitJSON[]
    viagens: ViagemJSON[]
    checkins: CheckInJSON[]
    /** v5 — ausente nos ficheiros anteriores. Sem esta lista, restaurar num
        telemóvel novo devolvia todas as peças aos rótulos base. */
    categorias?: CategoriaJSON[]
  }
}

// --- ler Blobs ---------------------------------------------------------------

const bytesDoBlob = async (blob: Blob) =>
  new Uint8Array(await blob.arrayBuffer())

const lerTexto = async (blob: Blob) =>
  new TextDecoder().decode(await bytesDoBlob(blob))

// --- fotos: Blob ⇄ data URL --------------------------------------------------

/** `btoa` só aceita uma string binária; os bytes vão em blocos para não
    rebentar a stack com fotos grandes. */
export async function blobParaDataUrl(blob: Blob): Promise<string> {
  const bytes = await bytesDoBlob(blob)
  let binario = ''
  const BLOCO = 0x8000
  for (let i = 0; i < bytes.length; i += BLOCO) {
    binario += String.fromCharCode(...bytes.subarray(i, i + BLOCO))
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binario)}`
}

export function dataUrlParaBlob(url: unknown): Blob {
  if (typeof url !== 'string') {
    throw new ErroBackup('O backup está corrompido: falta uma foto.')
  }
  const partes = /^data:([^;,]*);base64,([\s\S]*)$/.exec(url)
  if (!partes) {
    throw new ErroBackup('O backup está corrompido: uma foto não pôde ser lida.')
  }
  try {
    const binario = atob(partes[2])
    const bytes = new Uint8Array(binario.length)
    for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
    return new Blob([bytes], { type: partes[1] })
  } catch {
    throw new ErroBackup('O backup está corrompido: uma foto não pôde ser lida.')
  }
}

// --- exportar ----------------------------------------------------------------

const paraISO = (valor: Date | string): string =>
  valor instanceof Date ? valor.toISOString() : new Date(valor).toISOString()

/** Lê tudo o que está guardado e devolve o ficheiro de backup pronto a
    descarregar. */
export async function exportarTudo(): Promise<Blob> {
  const [pecas, outfits, viagens, checkins, categorias] = await Promise.all([
    db.pecas.toArray(),
    db.outfits.toArray(),
    db.viagens.toArray(),
    db.checkins.toArray(),
    db.categorias.toArray(),
  ])

  const backup: Backup = {
    versao: VERSAO_BACKUP,
    schemaDexie: db.verno,
    exportadoEm: new Date().toISOString(),
    dados: {
      pecas: await Promise.all(
        pecas.map(async (peca) => ({
          ...peca,
          foto: await blobParaDataUrl(peca.foto),
          createdAt: paraISO(peca.createdAt),
        })),
      ),
      outfits: await Promise.all(
        outfits.map(async (outfit) => ({
          ...outfit,
          foto: await blobParaDataUrl(outfit.foto),
          createdAt: paraISO(outfit.createdAt),
        })),
      ),
      viagens: viagens.map((viagem) => ({
        ...viagem,
        createdAt: paraISO(viagem.createdAt),
      })),
      checkins: checkins.map((checkin) => ({
        ...checkin,
        criadoEm: paraISO(checkin.criadoEm ?? meioDiaLocal(checkin.date)),
      })),
      categorias: categorias.map((categoria) => ({
        ...categoria,
        createdAt: paraISO(categoria.createdAt),
      })),
    },
  }

  return new Blob([JSON.stringify(backup)], { type: 'application/json' })
}

/** `grwm-backup-2026-07-27.json` */
export function nomeDoFicheiro(quando = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, '0')
  const dia = `${quando.getFullYear()}-${dois(quando.getMonth() + 1)}-${dois(quando.getDate())}`
  return `grwm-backup-${dia}.json`
}

// --- ler e validar -----------------------------------------------------------

function lista(valor: unknown, tabela: string): unknown[] {
  if (!Array.isArray(valor)) {
    throw new ErroBackup(`O backup está corrompido: falta a lista de ${tabela}.`)
  }
  if (valor.some((r) => r === null || typeof r !== 'object')) {
    throw new ErroBackup(`O backup está corrompido: a lista de ${tabela} tem entradas inválidas.`)
  }
  return valor
}

/** Lê o ficheiro e valida-o. Não toca na base de dados. */
export async function lerBackup(ficheiro: Blob): Promise<Backup> {
  const texto = await lerTexto(ficheiro)
  if (texto.trim() === '') {
    throw new ErroBackup('O ficheiro está vazio.')
  }

  let cru: unknown
  try {
    cru = JSON.parse(texto)
  } catch {
    throw new ErroBackup('Este ficheiro não é um backup do GRWM (não é JSON).')
  }

  if (cru === null || typeof cru !== 'object') {
    throw new ErroBackup('Este ficheiro não é um backup do GRWM.')
  }

  const objeto = cru as Record<string, unknown>
  if (typeof objeto.versao !== 'number' || objeto.dados === undefined) {
    throw new ErroBackup('Este ficheiro não é um backup do GRWM.')
  }
  if (objeto.versao !== VERSAO_BACKUP) {
    throw new ErroBackup(
      `Backup da versão ${objeto.versao} — esta app só lê backups da versão ${VERSAO_BACKUP}.`,
    )
  }
  if (objeto.dados === null || typeof objeto.dados !== 'object') {
    throw new ErroBackup('O backup está corrompido: não tem dados.')
  }

  const dados = objeto.dados as Record<string, unknown>
  lista(dados.pecas, 'peças')
  lista(dados.outfits, 'outfits')
  lista(dados.viagens, 'viagens')
  lista(dados.checkins, 'check-ins')
  // A lista da v5 só se valida se lá estiver: os ficheiros anteriores não a
  // têm e continuam a ser bons.
  if (dados.categorias !== undefined) lista(dados.categorias, 'categorias')

  return objeto as unknown as Backup
}

const resumir = (backup: Backup): ResumoBackup => ({
  pecas: backup.dados.pecas.length,
  outfits: backup.dados.outfits.length,
  viagens: backup.dados.viagens.length,
  checkins: backup.dados.checkins.length,
  exportadoEm: backup.exportadoEm,
})

/** O que este ficheiro traz, sem importar nada — para a UI mostrar antes de
    o utilizador confirmar. */
export async function resumoDoBackup(ficheiro: Blob): Promise<ResumoBackup> {
  return resumir(await lerBackup(ficheiro))
}

/** O que está guardado neste momento — o que o restauro vai apagar. */
export async function contagensAtuais(): Promise<Contagens> {
  const [pecas, outfits, viagens, checkins] = await Promise.all([
    db.pecas.count(),
    db.outfits.count(),
    db.viagens.count(),
    db.checkins.count(),
  ])
  return { pecas, outfits, viagens, checkins }
}

// --- importar ----------------------------------------------------------------

const paraData = (valor: unknown): Date => {
  const data = new Date(valor as string)
  if (Number.isNaN(data.getTime())) {
    throw new ErroBackup('O backup está corrompido: tem uma data inválida.')
  }
  return data
}

/**
 * RESTAURO: apaga o que lá está e escreve o conteúdo do ficheiro.
 *
 * Não é um merge — juntar catálogos de dispositivos diferentes exigiria
 * reconciliar ids (as ligações `Outfit.pecaIds` e `Viagem.mala` são por id) e
 * isso é sincronização, fora de scope. Os ids do ficheiro são preservados
 * tal e qual, para as ligações continuarem a apontar para as peças certas.
 *
 * Tudo acontece numa transação Dexie: se algo falhar a meio, a base fica como
 * estava.
 */
export async function importarTudo(ficheiro: Blob): Promise<ResumoBackup> {
  const backup = await lerBackup(ficheiro)

  // Converter antes da transação: esperar por promessas de fora do Dexie
  // dentro dela fecha-a antes de tempo.
  const pecas: Peca[] = backup.dados.pecas.map((peca) => {
    // O restauro escreve com `bulkAdd`, que não passa pelas migrações do
    // schema: um ficheiro exportado antes da v4 ainda traz `cor` e, sem isto,
    // reporia na base o campo fantasma que a migração v4 foi lá apagar.
    const { cor: _fora, ...resto } = peca as typeof peca & { cor?: string }
    return {
      ...resto,
      foto: dataUrlParaBlob(peca.foto),
      createdAt: paraData(peca.createdAt),
    }
  })
  const outfits: Outfit[] = backup.dados.outfits.map((outfit) => ({
    ...outfit,
    foto: dataUrlParaBlob(outfit.foto),
    createdAt: paraData(outfit.createdAt),
    // Ficheiro anterior à v3: sem ocasiões marcadas — e vazio quer dizer
    // "serve para todas", que é como estes outfits sempre se comportaram.
    ocasioes: outfit.ocasioes ?? [],
  }))
  const viagens: Viagem[] = backup.dados.viagens.map((viagem) => ({
    ...viagem,
    createdAt: paraData(viagem.createdAt),
  }))
  // Sem `criadoEm` (ficheiro anterior à v3) vale o meio-dia local da data, o
  // mesmo critério da migração do schema.
  const checkins: CheckIn[] = backup.dados.checkins.map((checkin) => ({
    ...checkin,
    // `String(...)`: num ficheiro corrompido a data pode não ser texto, e o
    // erro tem de sair como ErroBackup (em português) e não como TypeError.
    criadoEm: paraData(checkin.criadoEm ?? meioDiaLocal(String(checkin.date))),
  }))
  // Ficheiro anterior à v5: sem categorias do utilizador. As peças que lá
  // vêm também não têm `categoriaId`, por isso mostram-se pela base — que é o
  // estado em que essa exportação foi feita.
  const categorias: CategoriaCustom[] = (backup.dados.categorias ?? []).map(
    (categoria) => ({
      ...categoria,
      createdAt: paraData(categoria.createdAt),
    }),
  )

  try {
    await db.transaction(
      'rw',
      db.pecas,
      db.outfits,
      db.viagens,
      db.checkins,
      db.categorias,
      async () => {
        await Promise.all([
          db.pecas.clear(),
          db.outfits.clear(),
          db.viagens.clear(),
          db.checkins.clear(),
          db.categorias.clear(),
        ])
        await Promise.all([
          db.pecas.bulkAdd(pecas),
          db.outfits.bulkAdd(outfits),
          db.viagens.bulkAdd(viagens),
          db.checkins.bulkAdd(checkins),
          // Os ids são preservados como em todo o lado: `Peca.categoriaId`
          // liga-se por id e reatribuí-los devolvia as peças à base.
          db.categorias.bulkAdd(categorias),
        ])
      },
    )
  } catch (erro) {
    if (erro instanceof ErroBackup) throw erro
    throw new ErroBackup(
      'Não foi possível restaurar o backup. Nada foi alterado — o catálogo ficou como estava.',
    )
  }

  return resumir(backup)
}

// --- texto para a UI ---------------------------------------------------------

/** "12 peças, 5 outfits e 2 viagens" — usado na confirmação do restauro, onde
    o utilizador tem de perceber ao certo o que vai perder e o que vai ganhar. */
export function descreverContagens(c: Contagens): string {
  const partes: [number, string, string][] = [
    [c.pecas, 'peça', 'peças'],
    [c.outfits, 'outfit', 'outfits'],
    [c.viagens, 'viagem', 'viagens'],
    [c.checkins, 'check-in', 'check-ins'],
  ]
  const texto = partes
    .filter(([n]) => n > 0)
    .map(([n, singular, plural]) => `${n} ${n === 1 ? singular : plural}`)

  if (texto.length === 0) return 'nada'
  if (texto.length === 1) return texto[0]
  return `${texto.slice(0, -1).join(', ')} e ${texto[texto.length - 1]}`
}

/** "24 de julho de 2026, 09:31" — quando a cópia foi feita. */
export function dataDaCopia(iso: string): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return 'data desconhecida'
  return data.toLocaleString('pt-PT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// --- espaço ocupado ----------------------------------------------------------

/** Tamanho legível: `840 KB`, `1,2 MB`, `1,3 GB`. */
export function formatarBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  const mb = kb / 1024
  const decimal = (n: number) => n.toFixed(1).replace('.', ',')
  return mb < 1024 ? `${decimal(mb)} MB` : `${decimal(mb / 1024)} GB`
}
