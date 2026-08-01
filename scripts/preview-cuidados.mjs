/**
 * Gera `design-preview/cuidados.html` — a página de revisão dos símbolos de
 * conservação têxtil.
 *
 *     npm run preview:cuidados
 *
 * A página é estática e autónoma (abre-se a partir do disco, sem build e sem
 * servidor) e mostra os 19 símbolos por família, a 24, 32 e 48 px, sobre o
 * fundo e o traço do design system.
 *
 * O SVG **não é copiado**: sai de `svgCuidado()`, a mesma função que o
 * componente `SimboloCuidado` usa. O que se aprova aqui é literalmente o que
 * a app desenha. Como o módulo é TypeScript, passa primeiro pelo esbuild (já
 * cá está, é do Vite) para um ficheiro temporário que o Node consegue
 * importar.
 */
import { build } from 'esbuild'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const destino = path.join(raiz, 'design-preview', 'cuidados.html')

/** Compila os módulos da app e importa-os. */
async function carregarFonte() {
  const pasta = await mkdtemp(path.join(tmpdir(), 'grwm-cuidados-'))
  const saida = path.join(pasta, 'fonte.mjs')
  await build({
    stdin: {
      contents:
        "export { FAMILIAS_CUIDADOS } from './src/types'\n" +
        "export { svgCuidado } from './src/components/cuidados/desenhos'\n",
      resolveDir: raiz,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: saida,
    logLevel: 'silent',
  })
  const modulo = await import(pathToFileURL(saida).href)
  await rm(pasta, { recursive: true, force: true })
  return modulo
}

/** A mesma fonte da app, embutida — senão os graus da tina e o `P` do círculo
    apareciam noutro tipo de letra e a revisão não valia nada. */
async function fonteEmbutida() {
  const pesos = await Promise.all(
    [600, 700].map(async (peso) => {
      const ficheiro = path.join(
        raiz,
        `node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-${peso}-normal.woff2`,
      )
      const base64 = (await readFile(ficheiro)).toString('base64')
      return `@font-face{font-family:'Space Grotesk';font-style:normal;font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${base64}) format('woff2')}`
    }),
  )
  return pesos.join('\n')
}

const TAMANHOS = [24, 32, 48]

const escapar = (texto) =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function pagina(familias, svgCuidado, fonte) {
  const secoes = familias
    .map((familia) => {
      const simbolos = familia.opcoes
        .map(
          (opcao) => `        <figure class="simbolo">
          <div class="tamanhos">${TAMANHOS.map(
            (px) =>
              `<span class="caixa" style="font-size:${px}px" data-px="${px}">${svgCuidado(
                familia.chave,
                opcao.valor,
              )}</span>`,
          ).join('')}</div>
          <figcaption>
            <b>${escapar(opcao.label)}</b>
            <code>${escapar(familia.chave)} · ${escapar(opcao.valor)}</code>
          </figcaption>
        </figure>`,
        )
        .join('\n')
      return `      <section>
        <h2>${escapar(familia.titulo)}</h2>
        <div class="grelha">
${simbolos}
        </div>
      </section>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GRWM — Símbolos de conservação</title>
<style>
${fonte}
:root { --bg:#FBF9F8; --ink:#1A1A1A; --ink-3:#737373; --line-2:#D9DADA; }
* { box-sizing: border-box; }
body {
  margin:0; padding:32px 20px 64px; background:var(--bg); color:var(--ink);
  font-family:'Space Grotesk', system-ui, sans-serif; font-weight:600;
}
header { max-width:1100px; margin:0 auto 40px; }
h1 { font-size:28px; letter-spacing:-0.02em; text-transform:uppercase; margin:0 0 8px; }
header p { margin:0; font-weight:400; color:var(--ink-3); font-size:14px; max-width:60ch; }
main { max-width:1100px; margin:0 auto; }
section { margin-bottom:44px; }
h2 {
  font-size:12px; letter-spacing:0.1em; text-transform:uppercase;
  margin:0 0 16px; padding-bottom:8px; border-bottom:1px solid var(--ink);
}
.grelha { display:grid; grid-template-columns:repeat(auto-fill, minmax(200px,1fr)); gap:1px; }
.simbolo { margin:0; padding:20px 16px; background:var(--bg); outline:1px solid var(--line-2); }
.tamanhos { display:flex; align-items:flex-end; gap:16px; min-height:56px; }
.caixa { display:inline-flex; position:relative; }
.caixa::after {
  content:attr(data-px); position:absolute; left:50%; transform:translateX(-50%);
  top:calc(100% + 4px); font-size:9px; font-weight:500; color:var(--ink-3);
}
figcaption { margin-top:24px; display:flex; flex-direction:column; gap:4px; }
figcaption b { font-size:13px; letter-spacing:0.02em; }
figcaption code { font-size:10px; font-weight:400; color:var(--ink-3); font-family:ui-monospace, monospace; }
footer { max-width:1100px; margin:0 auto; font-size:12px; font-weight:400; color:var(--ink-3); }
</style>
</head>
<body>
<header>
  <h1>Símbolos de conservação</h1>
  <p>ISO 3758 (GINETEX), desenhados para o GRWM. Cada símbolo a 24, 32 e 48&nbsp;px, com o rótulo em PT-PT.
  Página gerada por <code>npm run preview:cuidados</code> a partir de <code>src/components/cuidados/desenhos.ts</code> — é o mesmo SVG que a app desenha.</p>
</header>
<main>
${secoes}
</main>
<footer>Fundo #FBF9F8 · traço #1A1A1A · viewBox 24 · stroke 1.5 · currentColor</footer>
</body>
</html>
`
}

const { FAMILIAS_CUIDADOS, svgCuidado } = await carregarFonte()
await writeFile(
  destino,
  pagina(FAMILIAS_CUIDADOS, svgCuidado, await fonteEmbutida()),
)
const total = FAMILIAS_CUIDADOS.reduce((n, f) => n + f.opcoes.length, 0)
console.log(
  `${total} símbolos → ${path.relative(raiz, destino)}`,
)
