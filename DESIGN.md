# GRWM — Design System "Mono-Chroma" (v2)

Substitui o "Editorial" (v1). Fonte: mockups HTML do Bruno (LuxeCloset Mono-Chroma) — monocromático de alto contraste, Space Grotesk, cantos retos, Material Symbols, labels uppercase com tracking, fotos grayscale em grelha.

## Tokens (CSS variables no `@theme` do Tailwind v4, `src/index.css`)

```
--color-bg:       #FBF9F8   /* fundo global */
--color-ink:      #1A1A1A   /* primário: texto, botões cheios, borders fortes */
--color-ink-2:    #4D4D4D   /* secundário */
--color-ink-3:    #737373   /* terciário, placeholders, nav inativa */
--color-line:     #1A1A1A   /* border forte (cartões interativos, inputs em foco) */
--color-line-2:   #D9DADA   /* hairline (divisores, borders em repouso) */
--color-white:    #FFFFFF   /* surface-container-lowest */
--color-s-low:    #F5F3F3   /* superfícies suaves */
--color-s:        #EFEDED   /* superfícies */
--color-s-high:   #E9E8E8   /* superfícies destacadas */
```

**Estritamente monocromático** — os pastéis do v1 (sage/clay/mist) saem. Sem cor de "danger": destrutivo = inversão (fundo `ink`, texto `bg`) + label explícito. O grain de papel do v1 sai (o Mono-Chroma é liso). Sem sombras — profundidade por border e inversão. Estados: hover/press invertem (fundo `ink`, texto `bg`), padrão dos mockups (`hover:bg-primary hover:text-on-primary`).

## Tipografia — Space Grotesk para tudo

`@fontsource/space-grotesk` (400/500/600/700, npm, sem CDN). Substitui Cormorant + Inter.

- `display`: 64px/1 (mobile) e 80px/88 (md+), weight 700, tracking -0.04em — temperatura do dia
- `headline-lg`: 28–32px, weight 600–700, tracking -0.02em, uppercase — títulos de página
- `headline-md`: 24px/32, weight 600, uppercase tracking-tight — títulos de cartão/secção
- `body-lg` 18px/28 e `body-md` 16px/24, weight 400
- `label-lg`: 14px/20, weight 600, uppercase, tracking 0.1em — botões, tabs, nomes em cartões
- `label-sm`: 12px/16, weight 500, uppercase, tracking 0.05em — micro-labels, categorias, badges

## Iconografia — Material Symbols Outlined

Package npm `material-symbols` (outlined, self-hosted, sem CDN), subsetada só com os ícones usados (ver "Assets" no ARCHITECTURE.md), `font-variation-settings: 'FILL' 0, 'wght' 300`. Ícones dos mockups: `wb_sunny` (Hoje), `checkroom` (Peças), `style` (Outfits), `travel_explore` (Viagens), `search`, `add`, `add_a_photo`, `arrow_back`, `check_circle`, `shuffle`, `favorite`, `location_on`, `calendar_today`, `check_box`/`check_box_outline_blank`, `rainy`/`cloud`/`partly_cloudy_day` (mapear WMO weatherCode → ícone), `edit`, `close`. Estado ativo/preenchido: `'FILL' 1`.

## Formas

- `border-radius: 0` em tudo (exceto avatares/round icons se existirem: none no MVP).
- Cartões interativos: `border 1px solid line-2`, hover/press → `line`; conteúdo com padding interno `p-2` e imagem com border própria (moldura dupla dos mockups de catálogo).
- Inputs: transparentes, só `border-bottom` (`line-2` em repouso → `line` em foco), label `label-sm` uppercase acima. Upload de foto: aspect 3/4, border dashed `line`, ícone `add_a_photo` + "TOQUE PARA CARREGAR FOTO".
- FAB: quadrado 56px, fundo `ink`, ícone `add`, fixo bottom-right acima da nav (adicionar peça/outfit).
- Nav inferior: ícone + label 10px uppercase tracking-widest; ativa = FILL 1 + bold + barra 2px `ink` por baixo; inativa `ink-3`. Labels PT: HOJE, PEÇAS, OUTFITS, VIAGENS.

## Fotos

- **Grelhas/browsing**: `grayscale` com transição para cor em hover/press (`hover:grayscale-0`, e em touch: cor quando o cartão está ativo/aberto).
- **Detalhe, formulários, proposta do dia**: cor normal — quando é preciso identificar a peça, a cor é informação.
- `object-contain` mantém-se (fotos inteiras, decisão anterior do Bruno). Fundo `s-low` atrás da foto.
- Aspect 3/4 nos cartões de peça e outfit (era square/3-4 misto — uniformizar 3/4).

## Features novas (dos mockups) — implicam modelo de dados

Dexie **version(2)** com upgrade (dados existentes do Bruno têm de sobreviver):

- `Peca.nome?: string` — nome da peça ("Blusa de Seda Marfim"); cartões mostram nome (fallback: label da categoria) + marca.
- `Peca.tags: string[]` (default `[]`) — "Estilo & Ocasião": chips no formulário (sugeridas: Casual, Formal, Trabalho, Desporto, Noite + adicionar custom), filtros no catálogo.
- `Outfit.favorito: boolean` (default `false`) — coração no cartão; favoritos ordenados primeiro no catálogo. **Não altera o motor de sugestão.**
- `Viagem.mala?: { pecaId: number; feito: boolean }[]` — checklist de mala persistido: ao abrir a viagem, a mala sugerida vira checklist; marcar "feito" persiste; "Adicionar item" abre picker de peças do catálogo para juntar manualmente. Recalcular sugestões não apaga o estado `feito` de peças que se mantêm.

### Por página

- **Hoje (v3 — escolha de ocasião primeiro)**: a página **não propõe nada até saber para que é**. Ordem do ecrã:
  1. Meteorologia (hero inalterado: sensação média em `display`, ícone, condição, máx/mín).
  2. **"JÁ VESTISTE HOJE"** — só se houver check-ins de hoje: linhas compactas (miniatura, nome do outfit, etiqueta da ocasião, hora), cada uma com ação discreta para remover (engano tem de ser desfazível; confirmação inline invertida).
  3. **Seletor de ocasião** — micro-label "O QUE VAIS FAZER?" + 4 botões em grelha 2×2, retangulares com hairline, ícone Material Symbol + label uppercase: CASUAL, DESPORTO, EVENTO, FORMAL. Press = inversão.
  4. Escolhida a ocasião, o seletor dá lugar à **proposta** (mesmo `OutfitDestaque` de hoje: foto a cores, tags, "Porquê este outfit?", VESTIR ESTE / OUTRA SUGESTÃO) com um cabeçalho que mostra a ocasião ativa e uma ação **‹ MUDAR OCASIÃO** para voltar ao seletor.
  5. **Ao marcar como usado, volta-se ao seletor** (não a um estado terminal): o utilizador pode escolher outra ocasião e vestir-se outra vez no mesmo dia. O outfit acabado de vestir aparece imediatamente em "JÁ VESTISTE HOJE".
  - Sem outfits elegíveis para a ocasião escolhida: EmptyState honesto que explica que nenhum outfit está marcado para essa ocasião, com CTA para /outfits. **Nunca** propor um outfit de outra ocasião sem o dizer.
- **Outfits (v3)**: formulário com seleção múltipla de ocasiões (chips, mesmo padrão das tags); filtro por ocasião no catálogo; cartão mostra as ocasiões em micro-label. Outfits sem ocasião marcada mostram "TODAS AS OCASIÕES" — é o comportamento real, não um erro.
- **Peças**: barra de pesquisa (nome/cor/marca/tecido, insensível a acentos) + chips de categoria + chips de tags; grelha 2 col (4 em md+); cartão com badge da categoria sobre a foto (canto inferior esq., fundo `white` border `line`), nome `label-lg` + marca `label-sm`; FAB adicionar. Formulário: upload 3/4 dashed; **cor predominante como grelha de swatches** (Branco #FFFFFF, Preto #1A1A1A, Cinza #9CA3AF, Bege #D6C7B2, Castanho #8B6F52, Azul #4A6FA5, Verde #5F7052, Vermelho #A94442, Rosa #D8A7B1, Amarelo #D9B84A + "Outra" → campo texto livre; guarda o NOME da cor em `Peca.cor`, string como hoje); tags com chips; warmth/impermeável mantêm-se (a UI atual, adaptada ao estilo).
- **Outfits**: pesquisa + filtro por tags das peças; cartão 3/4 com coração (canto sup. dir., fundo `bg/90` border `line`), contagem "N PEÇAS", chips com nomes das peças; favoritos primeiro.
- **Viagens**: form destino/datas com ícones e border-bottom; **cartão de previsão invertido** (fundo `ink`, texto `bg`): destino + intervalo, temperatura média em display, frase-resumo derivada da previsão (regras simples: chuva → "leva impermeável"; amplitude térmica > 8° → "camadas"; calor → "leve"), e fila horizontal de mini-cartões por dia (dia da semana, ícone, temperatura); mala como **checklist interativo** (check_box symbols, linha `s` com hover `s-high`, contagem "usada em N looks" como detalhe) + botão dashed ADICIONAR ITEM; looks planeados em grelha com badge "DIA N — data" sobre a foto.

## Símbolos de conservação (v4)

Os símbolos de etiqueta (ISO 3758 — tina, triângulo, quadrado, ferro, círculo) **não existem no Material Symbols** e têm de ser desenhados como SVG próprios em `src/components/cuidados/`. São formas geométricas monocromáticas a traço — nasceram para esta linguagem visual.

Regras de desenho: `viewBox="0 0 24 24"`, traço `currentColor`, `stroke-width` 1.5 (a condizer com o `wght 300` dos Material Symbols), `fill="none"` exceto onde o símbolo o exige (pontos do ferro/secagem são preenchidos), `stroke-linecap="square"` (a linguagem é reta). A proibição é sempre a **cruz sobre o símbolo**, como na norma — nunca uma variante inventada.

Acessibilidade: cada símbolo tem `role="img"` e `aria-label` em PT-PT ("Lavar a 30 graus", "Não passar a ferro"). **O símbolo sozinho nunca chega**: no formulário e no detalhe aparece sempre acompanhado do rótulo em texto, porque nem toda a gente lê a norma de cabeça.

Na **página da peça**: secção "CUIDADOS" com os símbolos escolhidos em linha, cada um com o seu rótulo por baixo em micro-label. Peça sem cuidados preenchidos: linha discreta a convidar a preencher a partir da etiqueta, sem alarmismo. No **formulário**: um grupo por família (Lavagem, Branqueamento, Secagem, Ferro, Limpeza a seco), seleção **única dentro de cada grupo** e reversível (tocar no selecionado limpa) — a etiqueta diz uma coisa por família.

## Fora de scope (dos mockups, não adaptar)

Avatar/perfil, sino de notificações, "Powered by AI Vision", favoritos dentro do plano de viagem, "Ver Mais Dicas". Não criar UI morta.

## O que NÃO muda

Motor de sugestão (funções e testes intactos), rotas, serviços de meteo/geo/fotos, localização manual, confirmações inline de apagar (re-estilizadas: painel invertido fundo `ink`), acessibilidade (contraste: `ink`/`ink-2` sobre `bg`/superfícies; `ink-3` nunca para texto essencial).
