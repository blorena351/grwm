/**
 * Desenhos dos símbolos de conservação têxtil (ISO 3758 / GINETEX).
 *
 * Estes símbolos não existem no Material Symbols — são desenhados aqui, um
 * por par (família, valor) de `Cuidados`. Ver DESIGN.md → "Símbolos de
 * conservação (v4)".
 *
 * **Fonte única de verdade**: o markup vive em strings, não em JSX, porque é
 * consumido por dois sítios — o componente `SimboloCuidado` e o gerador da
 * página de revisão (`scripts/preview-cuidados.mjs`). Assim a página de
 * revisão mostra exatamente o mesmo SVG que a app desenha, sem cópias.
 *
 * **Geometria**: as proporções vêm das figuras da norma (tina, ferro,
 * triângulo, quadrado, círculo), medidas sobre os desenhos oficiais numa tela
 * de 375 e reescaladas para o `viewBox` de 24. Onde a norma era ilegível a
 * 24 px, o desvio está comentado no sítio.
 */
import { opcaoCuidado } from '../../types'
import type { FamiliaCuidado, ValorCuidado } from '../../types'

// --- peças partilhadas -------------------------------------------------------

/** A cruz de proibição, sempre *por cima* do símbolo e a transbordar um pouco
    da sua caixa, como na norma. Cada família passa a sua caixa: a tina é
    baixa e larga, o quadrado é… quadrado, e uma cruz única para todos ficaria
    torta em metade deles. */
const cruz = (x0: number, y0: number, x1: number, y1: number) =>
  `<path d="M${x0} ${y0}L${x1} ${y1}M${x1} ${y0}L${x0} ${y1}"/>`

/** Os pontos de temperatura (ferro e secagem à máquina) são cheios — é a
    única exceção ao `fill="none"` do sistema. */
const pontos = (cxs: number[], cy: number) =>
  cxs
    .map(
      (cx) =>
        `<circle cx="${cx}" cy="${cy}" r="1.1" fill="currentColor" stroke="none"/>`,
    )
    .join('')

/** Texto dentro de um símbolo (graus na tina, `P` no círculo). `stroke="none"`
    senão o contorno de 1.5 engrossava as letras até as fechar. */
const texto = (conteudo: string, y: number, tamanho: number) =>
  `<text x="12" y="${y}" font-size="${tamanho}" font-weight="700"` +
  ` text-anchor="middle" fill="currentColor" stroke="none">${conteudo}</text>`

// --- lavagem: a tina ---------------------------------------------------------
//
// Trapézio aberto em cima (paredes a abrir, fundo reto) com a linha de água em
// onda lá dentro. Norma: largura no topo 300, altura 172, fundo 230 — aqui
// 18 de largura e 11.5 de altura. A altura está ~11% acima da norma de
// propósito: é o que dá espaço para os graus se lerem a 24 px, e uma tina
// 11% mais alta continua a ser a mesma silhueta. A onda tem três períodos
// completos, como na norma.

const TINA = '<path d="M3 6.3L5.06 17.8H18.94L21 6.3"/>'

const n = (v: number) => String(Math.round(v * 100) / 100)

const onda = (de: number, ate: number) => {
  const passo = (20.5 - 3.5) / 6 // meio período: três ondas de parede a parede
  let d = `M${n(de)} 8.9`
  for (let x = de; x < ate - 0.01; x += passo * 2) {
    const meio1 = x + passo / 2
    const meio2 = x + passo + passo / 2
    d += `C${n(meio1)} 8.9 ${n(meio1)} 7.5 ${n(x + passo)} 7.5`
    d += `C${n(meio2)} 7.5 ${n(meio2)} 8.9 ${n(x + passo * 2)} 8.9`
  }
  // `butt`: a onda morre em cima da parede da tina; uma ponta quadrada
  // espetava para fora do trapézio.
  return `<path stroke-linecap="butt" d="${d}"/>`
}

/** Onda inteira, de parede a parede (os extremos caem exatamente em cima das
    paredes inclinadas, à altura y=9.3). */
const ONDA = onda(3.5, 20.5)

/** Onda partida ao meio, para a mão passar pela água — é assim na norma. */
const ONDA_PARTIDA = onda(3.5, 9.17) + onda(14.83, 20.5)

/**
 * A mão, a mergulhar na água pelo topo, como na norma.
 *
 * Os cinco dedos da norma não cabem a 24 px — ficariam a menos de 1 px uns
 * dos outros e o traço de 1.5 fechava-os num borrão. A redução guarda os dois
 * sinais que a 24 px ainda dizem "mão": **um entalhe** entre dedos (a cunha
 * escura ao meio) e **o polegar de fora**, na diagonal. Sem eles a silhueta
 * lia-se como uma ferradura.
 */
const MAO =
  // Pulso estreito (passa pela abertura da onda), palma a alargar por baixo da
  // água e dois dedos com um entalhe fundo entre eles.
  '<path stroke-linejoin="round" d="M10.15 4.8C10.15 7.6 9.6 8.6 9.15 9.9' +
  'C8.75 11 8.65 12.3 8.9 13.6C9.15 14.85 9.75 15.55 10.45 15.55' +
  'C11.15 15.55 11.75 14.6 11.95 12.4C12.15 14.6 12.9 15.7 13.7 15.7' +
  'C14.6 15.7 15.2 14.5 15.25 12.6C15.3 11 15 9.5 14.35 8.4' +
  'C13.95 7.7 13.85 6.3 13.85 4.8"/>' +
  // polegar: lobo colado à palma, a sair na diagonal para a esquerda
  '<path stroke-linejoin="round" d="M9.3 10.4C7.95 10.7 7.05 11.8 7.4 12.8' +
  'C7.7 13.65 8.65 13.7 9.05 12.9"/>'

// --- ferro -------------------------------------------------------------------
//
// Silhueta da norma: pega em cima (traço que acaba solto à esquerda, como no
// desenho oficial), lado direito a abrir, base longa, bico à esquerda em curva
// côncava e a linha da sola. Proporções 300 × 183 → 18 × 11.6, com a linha da
// sola um pouco mais alta do que na norma para os pontos caberem lá dentro
// com ar à volta a 24 px — é a diferença entre contar um, dois ou três
// pontos e ver uma mancha.

const FERRO =
  '<path stroke-linejoin="round" d="M7.46 6.2H18.75L21 17.8H3' +
  'C3 17.8 6.38 11.4 9.75 11.4H19.76"/>'

/** Meio da sola: é ali que os pontos de temperatura vivem. */
const Y_PONTOS_FERRO = 14.6

// --- secagem -----------------------------------------------------------------

const QUADRADO = '<path d="M3.5 3.5H20.5V20.5H3.5Z"/>'

/**
 * Tambor. Na norma o círculo quase toca o quadrado; a 24 px os dois traços de
 * 1.5 encostavam-se e o símbolo fechava. Raio reduzido de 7.5 para 5.9 —
 * sobra ~1 px de ar de cada lado.
 */
const TAMBOR = '<circle cx="12" cy="12" r="5.9"/>'

// --- branqueamento -----------------------------------------------------------

const TRIANGULO = '<path d="M12 3.5L21 20H3Z"/>'

/**
 * Sem cloro: duas barras paralelas ao lado esquerdo do triângulo, que o
 * dividem em três fatias iguais na base (norma). `butt` porque morrem em cima
 * dos lados do triângulo.
 */
const BARRAS_SEM_CLORO =
  '<path stroke-linecap="butt" d="M15 9L9 20M18 14.5L15 20"/>'

// --- limpeza a seco ----------------------------------------------------------

const CIRCULO = '<circle cx="12" cy="12" r="8.5"/>'

// --- a biblioteca ------------------------------------------------------------

/** O desenho (conteúdo do `<svg>`) de cada par família + valor. Percorrido
    pelo teste a partir de `FAMILIAS_CUIDADOS`: um valor sem desenho aqui
    rebenta o teste em vez de aparecer vazio na app. */
export const DESENHOS: Record<
  FamiliaCuidado,
  Partial<Record<ValorCuidado, string>>
> = {
  lavagem: {
    'nao-lavar': TINA + ONDA + cruz(2.4, 5.1, 21.6, 19),
    mao: TINA + ONDA_PARTIDA + MAO,
    '30': TINA + ONDA + texto('30', 16.5, 8.6),
    '40': TINA + ONDA + texto('40', 16.5, 8.6),
    '60': TINA + ONDA + texto('60', 16.5, 8.6),
    '95': TINA + ONDA + texto('95', 16.5, 8.6),
  },
  branqueamento: {
    permitido: TRIANGULO,
    'sem-cloro': TRIANGULO + BARRAS_SEM_CLORO,
    nao: TRIANGULO + cruz(2.8, 3.4, 21.2, 20.6),
  },
  secagem: {
    'maquina-baixa': QUADRADO + TAMBOR + pontos([12], 12),
    'maquina-normal': QUADRADO + TAMBOR + pontos([9.5, 14.5], 12),
    'nao-maquina': QUADRADO + TAMBOR + cruz(2.6, 2.6, 21.4, 21.4),
    // Secagem natural em estendal: quadrado com uma barra vertical ao meio
    // (ISO 3758). A barra horizontal é outra coisa — secar na horizontal.
    estender: QUADRADO + '<path stroke-linecap="butt" d="M12 6.6V17.4"/>',
  },
  ferro: {
    baixa: FERRO + pontos([12], Y_PONTOS_FERRO),
    media: FERRO + pontos([9.7, 14.3], Y_PONTOS_FERRO),
    alta: FERRO + pontos([7.7, 12, 16.3], Y_PONTOS_FERRO),
    nao: FERRO + cruz(2.6, 5.3, 21.4, 18.7),
  },
  limpezaSeco: {
    profissional: CIRCULO + texto('P', 15.4, 9.5),
    nao: CIRCULO + cruz(2.6, 2.6, 21.4, 21.4),
  },
}

/** Atributos do `<svg>`: traço `currentColor` de 1.5 (a condizer com o
    `wght 300` dos Material Symbols), pontas retas, e `1em` de lado para o
    tamanho vir do `font-size` — como qualquer ícone da app. */
const ATRIBUTOS =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em"' +
  ' height="1em" fill="none" stroke="currentColor" stroke-width="1.5"' +
  ' stroke-linecap="square" stroke-linejoin="miter"'

const escaparAspas = (texto: string) => texto.replace(/"/g, '&quot;')

/**
 * O SVG completo de um símbolo, com `role="img"` e `aria-label` em PT-PT — o
 * símbolo tem de se anunciar sozinho a quem não o vê.
 *
 * Devolve `''` se o par não existir na norma (não há desenho a inventar).
 */
export function svgCuidado(
  familia: FamiliaCuidado,
  valor: ValorCuidado,
): string {
  const desenho = DESENHOS[familia]?.[valor]
  if (!desenho) return ''
  const opcao = opcaoCuidado(familia, valor)
  const rotulo = opcao ? (opcao.aria ?? opcao.label) : valor
  return `<svg ${ATRIBUTOS} role="img" aria-label="${escaparAspas(rotulo)}">${desenho}</svg>`
}
