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
| Router | **react-router-dom** | 4 páginas: Hoje, Peças, Outfits, Viagens. |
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
  cor: string;
  tecido: string;
  marca: string;
  tags: string[];             // v2 — estilo & ocasião ("Casual", "Formal", …); default []
  warmth: 1 | 2 | 3 | 4 | 5;  // default derivado de categoria+tecido, editável
  waterproof: boolean;
  notas?: string;
  createdAt: Date;
}

interface Outfit {
  id?: number;
  foto: Blob;
  nome: string;
  pecaIds: number[];          // ligação ao catálogo de peças
  favorito: boolean;          // v2 — ordena primeiro no catálogo; NÃO afeta o motor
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
  date: string;               // YYYY-MM-DD, único
  outfitId: number | null;    // outfit aceite
  sugeridos: number[];        // ids propostos nesse dia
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

Tabelas Dexie: `pecas`, `outfits`, `viagens`, `checkins` (índice único em `date`). Schema **version(2)** com upgrade: os campos v2 (`nome`, `tags`, `favorito`, `mala`) entram com defaults sem perder dados existentes.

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
    └── viagens/              # modo viagem "/viagens"
```

## Assets

**Fonte de ícones (Material Symbols) — subsetada.** O package npm
`material-symbols` traz a fonte completa: ~3.8 MB de woff2 para os ~30 ícones
que a app usa. Por isso o package é **devDependency** (só serve de origem para
o corte) e o que entra no bundle é um subset commitado:

| | Ficheiro | Tamanho |
|---|---|---|
| Antes | `material-symbols/material-symbols-outlined.woff2` | 3 960 704 B |
| Depois | `src/assets/material-symbols-subset.woff2` | 29 992 B |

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
