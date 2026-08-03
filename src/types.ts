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

/**
 * Categoria criada pelo utilizador (v5). O catálogo base é fechado de
 * propósito — é ele que alimenta `PESO_CATEGORIA` e `warmthSugerido` — por
 * isso uma categoria nova não inventa um valor do union: escolhe uma base
 * ("parecida com…") e o motor continua a ver só categorias que conhece.
 */
export interface CategoriaCustom {
  id?: number
  nome: string // "Polo" — o que o utilizador vê em toda a UI
  base: Categoria // "tshirt" — o que o motor vê
  createdAt: Date
}

export type Warmth = 1 | 2 | 3 | 4 | 5

/** Símbolos de conservação têxtil (ISO 3758), como vêm na etiqueta.
 *
 *  Todos os campos são opcionais: preenche-se só o que a etiqueta diz, e uma
 *  família sem valor quer dizer "a etiqueta não fala disto" — não "é
 *  proibido". Uma família tem sempre no máximo um valor, porque a etiqueta
 *  também só diz uma coisa por família. */
export interface Cuidados {
  lavagem?: 'nao-lavar' | 'mao' | '30' | '40' | '60' | '95'
  branqueamento?: 'permitido' | 'sem-cloro' | 'nao'
  secagem?: 'maquina-baixa' | 'maquina-normal' | 'nao-maquina' | 'estender'
  ferro?: 'baixa' | 'media' | 'alta' | 'nao'
  limpezaSeco?: 'profissional' | 'nao'
}

export interface Peca {
  id?: number
  foto: Blob // JPEG comprimido, max 1024px lado maior
  nome?: string // "Blusa de Seda Marfim"; fallback na UI: label da categoria
  categoria: Categoria
  /** v5 — a `CategoriaCustom` escolhida, se houver. Ausente (ou a apontar
      para uma categoria já apagada) quer dizer "mostra-te pelo rótulo da
      base"; ver `src/lib/categorias.ts`. */
  categoriaId?: number
  tecido: string
  marca: string
  tags: string[] // estilo & ocasião ("Casual", "Formal", …); default []
  cuidados?: Cuidados // símbolos da etiqueta; campo não indexado, sem migração
  /** Input meteorológico do motor (`outfitWarmth`/`scoreOutfit`). Já não se
      preenche à mão: é sempre derivado por `warmthSugerido(categoria, tecido)`
      ao guardar a peça. */
  warmth: Warmth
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

// --- cuidados: famílias, valores e rótulos -----------------------------------

/** Uma das cinco famílias da norma: lavagem, branqueamento, secagem, ferro,
    limpeza a seco. */
export type FamiliaCuidado = keyof Cuidados

/** Qualquer valor de qualquer família. Atenção: `'nao'` existe em três
    famílias e quer dizer coisas diferentes em cada uma — o rótulo e o desenho
    procuram-se sempre pelo par (família, valor). */
export type ValorCuidado = NonNullable<Cuidados[FamiliaCuidado]>

export interface OpcaoCuidado {
  valor: ValorCuidado
  /** Rótulo curto, para acompanhar o símbolo na UI. */
  label: string
  /** Para leitores de ecrã, quando o rótulo curto usa abreviaturas ou o
      símbolo `°`. Ausente = o `label` já serve. */
  aria?: string
}

export interface FamiliaCuidados {
  chave: FamiliaCuidado
  titulo: string
  opcoes: OpcaoCuidado[]
}

/** As cinco famílias com todos os valores possíveis, pela ordem em que a
    etiqueta os apresenta. É daqui que saem as grelhas do formulário e a
    biblioteca de desenhos — percorrer isto é a forma de não esquecer nenhum
    símbolo. */
export const FAMILIAS_CUIDADOS: FamiliaCuidados[] = [
  {
    chave: 'lavagem',
    titulo: 'Lavagem',
    opcoes: [
      { valor: 'nao-lavar', label: 'Não lavar' },
      { valor: 'mao', label: 'Lavar à mão' },
      { valor: '30', label: 'Lavar a 30°', aria: 'Lavar a 30 graus' },
      { valor: '40', label: 'Lavar a 40°', aria: 'Lavar a 40 graus' },
      { valor: '60', label: 'Lavar a 60°', aria: 'Lavar a 60 graus' },
      { valor: '95', label: 'Lavar a 95°', aria: 'Lavar a 95 graus' },
    ],
  },
  {
    chave: 'branqueamento',
    titulo: 'Branqueamento',
    opcoes: [
      { valor: 'permitido', label: 'Pode branquear' },
      { valor: 'sem-cloro', label: 'Branquear sem cloro' },
      { valor: 'nao', label: 'Não branquear' },
    ],
  },
  {
    chave: 'secagem',
    titulo: 'Secagem',
    opcoes: [
      {
        valor: 'maquina-baixa',
        label: 'Máquina, temp. baixa',
        aria: 'Secar na máquina a baixa temperatura',
      },
      {
        valor: 'maquina-normal',
        label: 'Máquina, temp. normal',
        aria: 'Secar na máquina a temperatura normal',
      },
      { valor: 'nao-maquina', label: 'Não secar na máquina' },
      { valor: 'estender', label: 'Estender para secar' },
    ],
  },
  {
    chave: 'ferro',
    titulo: 'Ferro',
    opcoes: [
      {
        valor: 'baixa',
        label: 'Ferro a 110°',
        aria: 'Passar a ferro a 110 graus',
      },
      {
        valor: 'media',
        label: 'Ferro a 150°',
        aria: 'Passar a ferro a 150 graus',
      },
      {
        valor: 'alta',
        label: 'Ferro a 200°',
        aria: 'Passar a ferro a 200 graus',
      },
      { valor: 'nao', label: 'Não passar a ferro' },
    ],
  },
  {
    chave: 'limpezaSeco',
    titulo: 'Limpeza a seco',
    opcoes: [
      {
        valor: 'profissional',
        label: 'Limpeza a seco',
        aria: 'Limpeza a seco profissional',
      },
      { valor: 'nao', label: 'Não limpar a seco' },
    ],
  },
]

/** A opção (rótulo incluído) de um par família + valor. `undefined` só
    acontece com um par que não existe na norma. */
export function opcaoCuidado(
  familia: FamiliaCuidado,
  valor: ValorCuidado,
): OpcaoCuidado | undefined {
  return FAMILIAS_CUIDADOS.find((f) => f.chave === familia)?.opcoes.find(
    (o) => o.valor === valor,
  )
}

/** Tags de estilo & ocasião sugeridas. O utilizador pode acrescentar as
    suas — `Peca.tags` é texto livre. */
export const TAGS_SUGERIDAS = [
  'Casual',
  'Formal',
  'Trabalho',
  'Desporto',
  'Noite',
]
