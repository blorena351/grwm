#!/usr/bin/env python3
"""Gera o subset da fonte Material Symbols Outlined usada pela app.

O package npm `material-symbols` traz a fonte completa (~3.8 MB de woff2, mais
de 3500 ícones). A app usa umas dezenas. Este script corta a fonte para os
ícones listados em `scripts/icones.json` e escreve o resultado em
`src/assets/material-symbols-subset.woff2` (~30 KB), que é o ficheiro que o
`src/index.css` referencia no `@font-face`.

    npm run icones          # requer python3 + fonttools + brotli

## Acrescentar um ícone novo

1. Juntar o nome do ícone a `scripts/icones.json` (ordem alfabética).
2. Correr `npm run icones` e commitar o `.woff2` gerado.

Se um ícone for usado no código sem estar na lista, o teste
`scripts/icones.test.mjs` falha — sem ele, o ícone renderizaria em silêncio
como o nome por extenso.

## Porquê estas opções

- Os nomes dos ícones são **ligaturas** (feature `rlig`): o texto "wb_sunny" é
  substituído pelo glifo do ícone. Por isso o subset tem de guardar as letras
  que compõem os nomes *e* os glifos dos ícones.
- `--no-layout-closure` é essencial: com o fecho de layout ligado, o fonttools
  vê que todas as letras do alfabeto estão presentes e mantém **todas** as
  ligaturas da fonte — ou seja, todos os ícones, e o subset não poupa nada.
- O nome do ícone nem sempre é o nome do glifo (`location_on` → glifo `place`),
  por isso resolvemos nome → glifo pela tabela GSUB em vez de assumir.
- Os eixos de variação (FILL, wght, GRAD, opsz) sobrevivem: o subsetter mantém
  `fvar`/`gvar` dos glifos guardados, que é o que dá as variantes `FILL 0` e
  `FILL 1` usadas pelo componente `Simbolo`.
"""

import json
import pathlib
import sys

from fontTools.subset import Options, Subsetter, load_font, save_font
from fontTools.ttLib import TTFont

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / "node_modules/material-symbols/material-symbols-outlined.woff2"
LISTA = RAIZ / "scripts/icones.json"
DESTINO = RAIZ / "src/assets/material-symbols-subset.woff2"


def mapa_de_ligaturas(fonte: TTFont) -> dict[tuple[str, ...], str]:
    """Sequência de glifos (as letras do nome) → glifo do ícone."""
    mapa: dict[tuple[str, ...], str] = {}
    for lookup in fonte["GSUB"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            tabela = getattr(sub, "ExtSubTable", sub)  # lookups de extensão
            if type(tabela).__name__ != "LigatureSubst":
                continue
            for primeiro, ligaturas in tabela.ligatures.items():
                for lig in ligaturas:
                    mapa[tuple([primeiro] + list(lig.Component))] = lig.LigGlyph
    return mapa


def main() -> int:
    if not ORIGEM.exists():
        print(f"Falta a fonte de origem: {ORIGEM}\nCorre `npm install`.", file=sys.stderr)
        return 1

    icones = json.loads(LISTA.read_text())

    fonte = TTFont(ORIGEM)
    cmap = fonte.getBestCmap()
    ligaturas = mapa_de_ligaturas(fonte)

    glifos, em_falta = [], []
    for nome in icones:
        chave = tuple(cmap[ord(c)] for c in nome)
        glifo = ligaturas.get(chave)
        (glifos.append(glifo) if glifo else em_falta.append(nome))
    fonte.close()

    if em_falta:
        print(
            "Ícones inexistentes na fonte (nome errado?): " + ", ".join(em_falta),
            file=sys.stderr,
        )
        return 1

    opcoes = Options()
    opcoes.flavor = "woff2"
    opcoes.layout_closure = False  # ver docstring
    opcoes.notdef_outline = True

    # As letras dos nomes têm de sobreviver: são os componentes das ligaturas.
    letras = "".join(sorted(set("".join(icones))))

    fonte = load_font(ORIGEM, opcoes)
    subsetter = Subsetter(options=opcoes)
    subsetter.populate(glyphs=glifos, text=letras)
    subsetter.subset(fonte)

    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    save_font(fonte, DESTINO, opcoes)
    fonte.close()

    antes = ORIGEM.stat().st_size
    depois = DESTINO.stat().st_size
    print(
        f"{len(icones)} ícones · {antes / 1024:.0f} KB → {depois / 1024:.0f} KB"
        f" ({depois / antes:.1%})\n{DESTINO.relative_to(RAIZ)}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
