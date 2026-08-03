# GRWM — Arquitetura

App que cataloga o guarda-roupa pessoal, acompanha meteorologia + localização, e sugere outfits diários e para viagens. Single-user, MVP.

## Decisões de arquitetura

| Decisão | Escolha | Porquê |
|---|---|---|
| Backend | **Nenhum — 100% client-side** | Single-user (multi-user fora de scope), fotos pessoais ficam no dispositivo (privacidade + zero custos de storage), e a API de meteorologia não exige chave — não há segredos a proteger num servidor. |
| Stack | **Vite + React 18 + TypeScript + Tailwind CSS** | Setup mínimo, build estático, DX rápida. |
| Storage | **IndexedDB via Dexie** | Metadados e fotos (Blobs) no mesmo storage local. Sem limite prático de 5MB do localStorage. |
| Meteorologia | **Open-Meteo** (`api.open-meteo.com`) | Grátis, **sem API key** (OpenWeatherMap exige key), previsão diária até 16 dias, e tem Geocoding API (`geocoding-api.open-meteo.com`) para pesquisar destinos de viagem. |
| Localização | **Geolocation API do browser** | Nativo, com permissão do utilizador. Fallback: última localização guardada. |
| Sugestões | **Motor rule-based em funções puras** (`src/engine/`) | Determinístico, testável com Vitest. IA fica para a fase 2. |
| Router | **react-router-dom** | 4 páginas com tab: Hoje, Peças, Outfits, Viagens. `/definicoes` não tem tab (a nav são 4) — entra-se pelo ícone no cabeçalho da Hoje. |
| Testes | **Vitest** | Obrigatório no motor de sugestão e repositório de dados. |
| PWA / service worker | Fora do MVP | Não é necessário para nenhuma feature core. |

## Modelo de dados (Dexie)

```ts
// src/types.ts — fonte de verdade
type Categoria = "top" | "camisa" | "camisola" | "casaco" | "calcas"
  | "calcoes" | "saia" | "vestido" | "sapatos" | "acessorio";

interface Peca {
  id?: number;
  foto: Blob;                 // JPEG comprimido, max 1024px lado maior
  nome?: string;              // v2 — "Blusa de Seda Marfim"; fallback na UI: label da categoria
  categoria: Categoria;
  tecido: string;
  marca: string;
  tags: string[];             // v2 — estilo & ocasião ("Casual", "Formal", …); default []
  cuidados?: Cuidados;        // símbolos da etiqueta; campo não indexado, sem migração
  warmth: 1 | 2 | 3 | 4 | 5;  // v4 — SEMPRE derivado de categoria+tecido ao guardar; não é campo de formulário
  waterproof: boolean;
  notas?: string;
  createdAt: Date;
}

type Ocasiao = "casual" | "desporto" | "evento" | "formal";  // v3

// v4 — símbolos de conservação têxtil (ISO 3758), como vêm na etiqueta.
// Todos opcionais: preenche-se só o que a etiqueta diz.
interface Cuidados {
  lavagem?: "nao-lavar" | "mao" | "30" | "40" | "60" | "95";
  branqueamento?: "permitido" | "sem-cloro" | "nao";
  secagem?: "maquina-baixa" | "maquina-normal" | "nao-maquina" | "estender";
  ferro?: "baixa" | "media" | "alta" | "nao";
  limpezaSeco?: "profissional" | "nao";
}

interface Outfit {
  id?: number;
  foto: Blob;
  nome: string;
  pecaIds: number[];          // ligação ao catálogo de peças
  favorito: boolean;          // v2 — ordena primeiro no catálogo; NÃO afeta o motor
  ocasioes: Ocasiao[];        // v3 — default []; VAZIO = serve para qualquer ocasião
  createdAt: Date;
}

interface Viagem {
  id?: number;
  destino: { nome: string; lat: number; lon: number; pais: string };
  dataInicio: string;         // YYYY-MM-DD
  dataFim: string;
  mala?: { pecaId: number; feito: boolean }[]; // v2 — checklist de mala persistido
  createdAt: Date;
}

interface CheckIn {
  id?: number;
  date: string;               // YYYY-MM-DD — v3: JÁ NÃO É ÚNICO (vários por dia)
  outfitId: number | null;    // outfit aceite
  ocasiao?: Ocasiao;          // v3 — ocasião escolhida; ausente nos check-ins v2
  criadoEm: Date;             // v3 — ordena os vários check-ins do mesmo dia
  sugeridos: number[];        // ids propostos nessa escolha
  weather: DailyWeather;      // snapshot do dia
}

interface DailyWeather {
  date: string;
  tMin: number; tMax: number;
  apparentMin: number; apparentMax: number;
  precipProb: number;         // %
  windMax: number;            // km/h
  weatherCode: number;        // WMO code
}
```

Tabelas Dexie: `pecas`, `outfits`, `viagens`, `checkins`, `categorias` (v5). Schema **version(2)**: campos `nome`, `tags`, `favorito`, `mala` com defaults. Schema **version(3)**: ocasiões. Schema **version(4)**: apaga `Peca.cor`. Schema **version(5)**: categorias do utilizador.

### v5 — categorias criadas pelo utilizador

O catálogo de categorias era fechado e faltavam peças reais (um polo, por exemplo). Passa a poder acrescentar-se — **sem abrir o tipo `Categoria`**, que é o que protege o motor.

```ts
interface CategoriaCustom {
  id?: number;
  nome: string;        // "Polo" — o que o utilizador vê
  base: Categoria;     // "tshirt" — o que o motor vê
  createdAt: Date;
}

interface Peca {
  categoria: Categoria;       // continua o union fechado: a BASE
  categoriaId?: number;       // v5 — aponta para a CategoriaCustom escolhida
  …
}
```

**Porquê dois campos em vez de `categoria: string`**: a categoria alimenta dois cálculos — `PESO_CATEGORIA` (casaco ×2, principais ×1, sapatos/acessórios ×0.5) e a base de `warmthSugerido`. Uma categoria nova sem esses valores daria `undefined` → `NaN` no `outfitWarmth`, partindo as sugestões sem erro visível. Ao pedir "parecida com…" na criação, a app deriva os dois valores de uma pergunta que o utilizador percebe, e o motor continua a receber apenas categorias que conhece. **`src/engine/` não muda.**

Regras:
- O nome é o que aparece em toda a UI (cartões, detalhe, filtros); sem `categoriaId`, mostra-se o rótulo da base.
- Filtros do catálogo listam as categorias base em uso **mais** as do utilizador.
- Apagar uma categoria do utilizador não apaga peças: elas voltam a mostrar-se pela base (`categoriaId` é limpo). Nunca destruir dados por causa de uma etiqueta.
- Nomes duplicados (mesmo nome, ignorando acentos e maiúsculas) são recusados na criação.

### v3 — Ocasiões e vários check-ins por dia

O utilizador veste-se mais do que uma vez por dia (desporto de manhã, formal ao almoço). Isso obriga a duas mudanças:

1. **`checkins.date` deixa de ser índice único.** Passam a existir N check-ins por dia, ordenados por `criadoEm`. Migração: os check-ins existentes ganham `criadoEm` derivado da data (meio-dia local) e ficam **sem** `ocasiao` — não sabemos qual era, e inventar seria mentir sobre o histórico.
2. **`Outfit.ocasioes: Ocasiao[]`**, default `[]`. **Vazio significa "serve para qualquer ocasião"**, não "não serve para nenhuma" — sem isto, os outfits criados antes da v3 desapareciam de todas as sugestões.

**O motor de sugestão não muda.** A filtragem por ocasião acontece *antes* da chamada: `outfitsParaOcasiao(outfits, ocasiao)` (função pura em `src/lib/ocasioes.ts`) reduz o catálogo, e `suggestDaily` recebe já só os elegíveis. Assim as 38 provas do motor continuam válidas e a ocasião não contamina o cálculo de warmth/chuva/recência.

**Recência com vários check-ins por dia**: a janela do motor continua a ser de 3 check-ins — que agora significa "as últimas 3 vezes que te vestiste" em vez de "os últimos 3 dias". É o comportamento desejado: se vestiste um outfit de manhã, não deve ser a primeira sugestão à tarde.

### v4 — formulário de peças mais curto: sai a cor, o warmth passa a derivado

Dois campos do formulário de peças não pagavam o trabalho de os preencher.
Cada um saiu de maneira diferente, porque só um deles era mesmo inútil:

1. **`Peca.cor` sai por completo.** Era só metadados: não entrava no motor,
   nem em filtros, nem em nada além de uma linha no detalhe e meia linha no
   cartão. Saiu do modelo, do formulário (a grelha de swatches e o
   `pages/pecas/cores.ts` deixaram de existir), do detalhe, do cartão e da
   pesquisa — `correspondePeca` procura agora em nome, marca e tecido.
   A migração **version(4)** apaga a propriedade dos registos guardados: um
   campo que já ninguém lê nem consegue editar é dados fantasma, e voltaria a
   viajar em cada ficheiro de backup. Pela mesma razão, `importarTudo` filtra
   `cor` ao restaurar — o restauro escreve com `bulkAdd` e não passa pelas
   migrações, por isso um ficheiro exportado antes da v4 repunha o campo.

2. **`Peca.warmth` sai da interface mas fica no modelo.** É o input
   meteorológico do motor (`outfitWarmth` → `scoreOutfit`): sem ele as
   propostas deixavam de responder ao tempo. O que muda é quem o escreve —
   deixa de ser o utilizador e passa a ser sempre
   `warmthSugerido(categoria, tecido)`, aplicado em `PecasPage.guardar` tanto
   ao criar como ao editar. `DadosPeca` já não transporta `warmth`.
   **O motor não muda** (as provas de `src/engine/` ficam intactas).

   Os registos existentes **mantêm** o warmth que têm: pode ter sido afinado à
   mão no formulário antigo, e recalculá-los em massa na migração deitaria
   fora essa afinação. Só são recalculados quando a peça for editada e
   guardada — a partir daí o valor é o derivado.

`waterproof` **mantém-se** no formulário: é o outro input meteorológico do
motor (a penalização de chuva) e é coisa que se sabe olhando para a peça.

No cartão, a linha que dizia `marca · cor` passa a mostrar só a marca; sem
marca fica `—`, para a linha ocupar sempre a mesma altura e a grelha não
ficar aos degraus (é o mesmo travessão que o detalhe usa num campo vazio).
O cartão também **deixa de mostrar o warmth** (era uma fila de pontos por
baixo da marca): um valor que o utilizador já não escreve nem sabe ler não
tem lugar na grelha. Fica só o `imperm.`, que ainda se escolhe no formulário
— e só quando é verdade, sem linha reservada.

## Motor de sugestão (`src/engine/suggest.ts` — funções puras)

1. `targetWarmth(w: DailyWeather): number` — a partir da média de `apparentMin/apparentMax`: ≥24° → 1 · 18–24° → 2 · 12–18° → 3 · 6–12° → 4 · <6° → 5.
2. `outfitWarmth(pecas: Peca[]): number` — média ponderada dos warmth das peças: casaco ×2, top/camisa/camisola/calças/saia/vestido/calções ×1, sapatos/acessório ×0.5.
3. `scoreOutfit(outfit, pecas, w, historico): number`
   - base: `5 − |outfitWarmth − targetWarmth|`
   - chuva: se `precipProb ≥ 50` e nenhuma peça `waterproof` → −2; com waterproof → +1
   - recência: outfit aceite ou sugerido nos últimos 3 check-ins → −1
4. `suggestDaily(...)` — devolve outfits ordenados por score (desc), desempate por menos usado recentemente.
5. `suggestTrip(dias: DailyWeather[], ...)` — top outfit por dia → lista de mala = união das peças (sem duplicados) + outfits por dia. Se a viagem exceder os 16 dias de previsão, sugerir só para os dias com previsão e sinalizar os restantes.

## Serviços (`src/services/`)

- `weather.ts` — `getForecast(lat, lon, dias)` → Open-Meteo `/v1/forecast` com `daily=temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max,weather_code&timezone=auto`. Mapear para `DailyWeather[]`.
- `geocode.ts` — `searchPlaces(q)` → Open-Meteo geocoding `/v1/search?name=...&language=pt&count=5`.
- `location.ts` — hook `useLocation()`: pede geolocalização, guarda última posição conhecida em Dexie/localStorage como fallback, expõe `{coords, status}`.
- `photos.ts` — `compressPhoto(file: File): Promise<Blob>` via canvas (max 1024px, JPEG q0.8); `usePhotoUrl(blob)` com `URL.createObjectURL` + cleanup.

## Cópia de segurança (`src/lib/backup.ts`)

Não há servidor nem contas: os dados são **por dispositivo** e correm três
riscos — o utilizador limpar os dados do browser, o Safari do iPhone despejar
o storage de sites não visitados há uma semana, e a perda do dispositivo. A
página `/definicoes` responde a isso com um ficheiro de backup, contagens do
que está guardado e o pedido de storage persistente.

**Formato** — um JSON único, fotos incluídas:

```jsonc
{
  "versao": 1,          // versão do formato do ficheiro
  "schemaDexie": 2,     // versão do schema na altura da exportação (informativo)
  "exportadoEm": "2026-07-27T04:37:53.622Z",
  "dados": { "pecas": [], "outfits": [], "viagens": [], "checkins": [],
             "categorias": [] }
}
```

- As fotos (`Blob`) viajam como **data URL base64** (`data:image/jpeg;base64,…`);
  as datas em ISO, e voltam a ser `Date` no restauro.
- Os **ids são preservados** tal e qual: `Outfit.pecaIds`, `Viagem.mala` e
  `Peca.categoriaId` ligam-se por id e reatribuí-los partiria as ligações.
- `categorias` entrou na v5 e é **opcional na leitura**: os ficheiros
  exportados antes dela restauram-se na mesma (ficam sem categorias do
  utilizador, e as peças mostram-se pelos rótulos base). Sem esta lista,
  restaurar num telemóvel novo renomeava o guarda-roupa todo.
- Nome do ficheiro: `grwm-backup-YYYY-MM-DD.json`.

**Restaurar substitui, não junta.** O restauro apaga o conteúdo atual e escreve
o do ficheiro, numa transação Dexie (se falhar a meio, a base fica como
estava). Juntar dois catálogos obrigaria a reconciliar ids em conflito entre
dispositivos — isso é sincronização, e sincronização exige servidor, que é
precisamente o que a app não tem. A UI mostra o `resumoDoBackup` antes de
confirmar, com quantos itens são apagados e quantos importados.

**Storage persistente** — `navigator.storage.persist()` só é chamado por acção
explícita do utilizador, no botão da página de definições. Chamá-lo no arranque
faz o Firefox abrir um pedido de permissão vindo do nada.

**Nota sobre os testes**: o `Blob` do jsdom não sobrevive ao structured clone do
IndexedDB (volta como objeto vazio), o que faria os testes de fotos falhar por
causa do ambiente. O `src/test/setup.ts` troca o `Blob` global pelo do Node,
que sobrevive intacto e se comporta como o dos browsers.

## Estrutura de ficheiros

```
src/
├── main.tsx / App.tsx        # router + layout (nav inferior mobile-first)
├── types.ts
├── db/schema.ts              # Dexie
├── db/repo.ts                # CRUD por entidade
├── services/                 # weather, geocode, location, photos
├── engine/suggest.ts (+ .test.ts)
├── components/               # PecaCard, OutfitCard, WeatherBadge, PhotoInput, EmptyState
└── pages/
    ├── hoje/                 # check-in diário (página inicial "/")
    ├── pecas/                # catálogo de peças  "/pecas"
    ├── outfits/              # catálogo de outfits "/outfits"
    ├── viagens/              # modo viagem "/viagens"
    └── definicoes/           # dados, backup e proteção "/definicoes"
```

## Assets

**Fonte de ícones (Material Symbols) — subsetada.** O package npm
`material-symbols` traz a fonte completa: ~3.8 MB de woff2 para os ~30 ícones
que a app usa. Por isso o package é **devDependency** (só serve de origem para
o corte) e o que entra no bundle é um subset commitado:

| | Ficheiro | Tamanho |
|---|---|---|
| Antes | `material-symbols/material-symbols-outlined.woff2` | 3 960 704 B |
| Depois | `src/assets/material-symbols-subset.woff2` | 37 808 B |

- Lista de ícones: `scripts/icones.json`.
- Gerador: `scripts/subset-icones.py` (`npm run icones`, precisa de python3 com
  fonttools + brotli). Os eixos de variação sobrevivem ao corte — `FILL 0/1` e
  `wght` continuam a funcionar — e as ligaturas dos nomes também.
- O `@font-face` está em `src/index.css` e mantém o nome de família
  `Material Symbols Outlined`; as utilities `simbolo`/`simbolo-cheio` e a API do
  componente `Simbolo` não mudam.

**Acrescentar um ícone novo:** juntar o nome a `scripts/icones.json`, correr
`npm run icones`, commitar o `.woff2` gerado.

Um ícone usado sem estar no subset falha em silêncio (o browser mostra o nome
por extenso). `scripts/icones.test.mjs` varre o código, reconstrói o inventário
real de ícones — props `nome` do `Simbolo`, valores `simbolo` das tabs/
`EmptyState`/`FAB`, e o mapa WMO do `weatherIcon` — e falha se divergir da
lista, nos dois sentidos (ícone a faltar, ícone a mais).

## Regras para o desenvolvimento

- UI em **Português de Portugal**, mobile-first (é uma app de usar de manhã ao telemóvel).
- Cada feature vive na sua pasta em `pages/` — **não editar páginas de outras features** nem `App.tsx` depois da fundação estar feita.
- Componentes partilhados só em `components/`; lógica partilhada só em `engine/`, `db/`, `services/`.
- `npm run build` e `npx vitest run` têm de passar antes de dar por terminado.
