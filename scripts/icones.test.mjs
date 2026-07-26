/**
 * Rede de segurança do subset de ícones.
 *
 * A fonte de ícones é cortada para os nomes listados em `scripts/icones.json`
 * (ver `scripts/subset-icones.py`). Um ícone usado no código mas ausente da
 * lista falha *em silêncio* no browser: a ligatura não existe e o utilizador
 * vê o nome por extenso ("check_circle") onde devia estar o símbolo.
 *
 * Este teste varre o código, reconstrói o inventário real de ícones e
 * compara-o com a lista. Se falhar, ou se acrescenta o nome a
 * `scripts/icones.json` e se corre `npm run icones`, ou se deixa de usar o
 * ícone.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = dirname(dirname(fileURLToPath(import.meta.url)))
const SRC = join(RAIZ, 'src')

/** Orçamento do asset — o package completo tem ~3.8 MB. */
const MAX_BYTES = 60 * 1024

/** Expressões `nome={...}` sem literais que sabemos resolver de outra forma:
    a prop/variável `simbolo` (coberta pelo varrimento) e o `weatherIcon`
    (coberto por chamada directa). Qualquer outra tem de ser adicionada aqui
    *e* ao varrimento — senão passa a haver ícones invisíveis a este teste. */
const INDIRECCOES_CONHECIDAS = [/^simbolo$/, /^tab\.simbolo$/, /^weatherIcon\(/]

function ficheirosFonte(dir) {
  return readdirSync(dir).flatMap((entrada) => {
    const caminho = join(dir, entrada)
    if (statSync(caminho).isDirectory()) return ficheirosFonte(caminho)
    if (!/\.tsx?$/.test(caminho) || /\.test\.tsx?$/.test(caminho)) return []
    return [caminho]
  })
}

const LITERAL = String.raw`"([^"]+)"|'([^']+)'`

/** Inventário de ícones a partir do código: props `nome` do `Simbolo` e
    valores `simbolo` (tabs da nav, `EmptyState`, `FAB`) que lhe chegam. */
function varrerCodigo() {
  const icones = new Set()
  const porResolver = []

  for (const caminho of ficheirosFonte(SRC)) {
    const codigo = readFileSync(caminho, 'utf8')

    for (const m of codigo.matchAll(
      new RegExp(String.raw`\bnome=(?:${LITERAL}|\{([^}]*)\})`, 'g'),
    )) {
      const [, aspasDuplas, aspasSimples, expressao] = m
      if (aspasDuplas || aspasSimples) {
        icones.add(aspasDuplas ?? aspasSimples)
        continue
      }
      // `nome={feito ? 'check_box' : 'check_box_outline_blank'}` e afins.
      const literais = [...expressao.matchAll(new RegExp(LITERAL, 'g'))]
      if (literais.length > 0) {
        for (const l of literais) icones.add(l[1] ?? l[2])
        continue
      }
      const expr = expressao.trim()
      if (!INDIRECCOES_CONHECIDAS.some((re) => re.test(expr))) {
        porResolver.push(`${relative(RAIZ, caminho)}: nome={${expr}}`)
      }
    }

    // `simbolo="x"`, `simbolo: 'x'` (tabs) e `simbolo = 'x'` (default do FAB).
    for (const m of codigo.matchAll(
      new RegExp(String.raw`\bsimbolo\s*[=:]\s*(?:${LITERAL})`, 'g'),
    )) {
      icones.add(m[1] ?? m[2])
    }
  }

  return { icones, porResolver }
}

const lista = JSON.parse(readFileSync(join(RAIZ, 'scripts/icones.json'), 'utf8'))
const { icones, porResolver } = varrerCodigo()

// Mapa WMO → ícone: em vez de o parsear, chama-se a função (0–99 cobre todos
// os códigos WMO, e um código desconhecido dá o fallback).
const { weatherIcon } = await import('../src/components/WeatherBadge.tsx')
for (let code = 0; code <= 99; code++) icones.add(weatherIcon(code))
icones.add(weatherIcon(-1))

describe('subset de ícones', () => {
  it('não tem usos dinâmicos que o varrimento não saiba resolver', () => {
    expect(porResolver).toEqual([])
  })

  it('cobre todos os ícones usados no código', () => {
    const emFalta = [...icones].filter((i) => !lista.includes(i)).sort()
    expect(
      emFalta,
      `ícones usados fora do subset (renderizam como texto): ${emFalta.join(', ')}.` +
        ' Junta-os a scripts/icones.json e corre `npm run icones`.',
    ).toEqual([])
  })

  it('não guarda ícones que já ninguém usa', () => {
    const aMais = lista.filter((i) => !icones.has(i)).sort()
    expect(
      aMais,
      `ícones no subset sem uso no código: ${aMais.join(', ')}.` +
        ' Remove-os de scripts/icones.json e corre `npm run icones`.',
    ).toEqual([])
  })

  it('mantém a lista ordenada e sem repetidos', () => {
    expect(lista).toEqual([...new Set(lista)].sort())
  })

  it('gera um asset dentro do orçamento', () => {
    const { size } = statSync(join(RAIZ, 'src/assets/material-symbols-subset.woff2'))
    expect(size).toBeLessThanOrEqual(MAX_BYTES)
  })
})
