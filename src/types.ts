// Fonte de verdade do modelo de dados (ver ARCHITECTURE.md).

export type Categoria =
  | 'top'
  | 'tshirt'
  | 'camisa'
  | 'camisola'
  | 'casaco'
  | 'calcas'
  | 'calcoes'
  | 'saia'
  | 'vestido'
  | 'sapatos'
  | 'acessorio'

export type Warmth = 1 | 2 | 3 | 4 | 5

export interface Peca {
  id?: number
  foto: Blob // JPEG comprimido, max 1024px lado maior
  nome?: string // "Blusa de Seda Marfim"; fallback na UI: label da categoria
  categoria: Categoria
  cor: string
  tecido: string
  marca: string
  tags: string[] // estilo & ocasião ("Casual", "Formal", …); default []
  warmth: Warmth // default derivado de categoria+tecido, editável
  waterproof: boolean
  notas?: string
  createdAt: Date
}

/** Para que serve o outfit. O utilizador veste-se mais do que uma vez por dia
    (desporto de manhã, formal ao almoço) — ver ARCHITECTURE.md → v3. */
export type Ocasiao = 'casual' | 'desporto' | 'evento' | 'formal'

export interface Outfit {
  id?: number
  foto: Blob
  nome: string
  pecaIds: number[] // ligação ao catálogo de peças
  favorito: boolean // ordena primeiro no catálogo; NÃO afeta o motor
  ocasioes: Ocasiao[] // default []; VAZIO = serve para qualquer ocasião
  createdAt: Date
}

/** Item da checklist de mala de uma viagem. */
export interface ItemMala {
  pecaId: number
  feito: boolean
}

export interface Destino {
  nome: string
  lat: number
  lon: number
  pais: string
}

export interface Viagem {
  id?: number
  destino: Destino
  dataInicio: string // YYYY-MM-DD
  dataFim: string
  mala?: ItemMala[] // checklist de mala persistido
  createdAt: Date
}

export interface DailyWeather {
  date: string
  tMin: number
  tMax: number
  apparentMin: number
  apparentMax: number
  precipProb: number // %
  windMax: number // km/h
  weatherCode: number // WMO code
}

export interface CheckIn {
  id?: number
  date: string // YYYY-MM-DD — vários check-ins podem partilhar o mesmo dia
  outfitId: number | null // outfit aceite
  ocasiao?: Ocasiao // ausente nos check-ins anteriores à v3
  criadoEm: Date // ordena os vários check-ins do mesmo dia
  sugeridos: number[] // ids propostos nessa escolha
  weather: DailyWeather // snapshot do dia
}

/** Rótulos em Português de Portugal para as categorias. */
export const CATEGORIA_LABELS: Record<Categoria, string> = {
  top: 'Top',
  tshirt: 'T-shirt',
  camisa: 'Camisa',
  camisola: 'Camisola',
  casaco: 'Casaco',
  calcas: 'Calças',
  calcoes: 'Calções',
  saia: 'Saia',
  vestido: 'Vestido',
  sapatos: 'Sapatos',
  acessorio: 'Acessório',
}

export const CATEGORIAS = Object.keys(CATEGORIA_LABELS) as Categoria[]

/** Rótulos em Português de Portugal para as ocasiões. */
export const OCASIAO_LABELS: Record<Ocasiao, string> = {
  casual: 'Casual',
  desporto: 'Desporto',
  evento: 'Evento',
  formal: 'Formal',
}

export const OCASIOES = Object.keys(OCASIAO_LABELS) as Ocasiao[]

/** Tags de estilo & ocasião sugeridas. O utilizador pode acrescentar as
    suas — `Peca.tags` é texto livre. */
export const TAGS_SUGERIDAS = [
  'Casual',
  'Formal',
  'Trabalho',
  'Desporto',
  'Noite',
]
