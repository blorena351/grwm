import { useState } from 'react'
import { PhotoInput } from '../../components/PhotoInput'
import { Simbolo } from '../../components/Simbolo'
import { SimboloCuidado } from '../../components/cuidados/SimboloCuidado'
import { TagChips } from '../../components/TagChips'
import {
  CATEGORIAS,
  CATEGORIA_LABELS,
  FAMILIAS_CUIDADOS,
  TAGS_SUGERIDAS,
  type Categoria,
  type Cuidados,
  type FamiliaCuidado,
  type Peca,
  type ValorCuidado,
  type Warmth,
} from '../../types'
import { CORES, corDoSwatch } from './cores'
import { normalizarCuidados, type EscolhasCuidados } from './cuidados'
import { warmthSugerido } from './warmth'

const WARMTH_VALORES: Warmth[] = [1, 2, 3, 4, 5]

const CAMPO = 'campo'

export interface DadosPeca {
  foto: Blob
  nome: string
  categoria: Categoria
  cor: string
  tecido: string
  marca: string
  tags: string[]
  /** `undefined` quando nenhuma família foi preenchida — a peça fica sem o
      campo em vez de ficar com um `{}` na base. */
  cuidados: Cuidados | undefined
  warmth: Warmth
  waterproof: boolean
  notas: string
}

interface Props {
  /** Preenchido em modo de edição. */
  peca?: Peca
  /** Tags já usadas no catálogo, para juntar às sugeridas. */
  tagsConhecidas?: string[]
  onGuardar: (dados: DadosPeca) => void
  onCancelar: () => void
}

// Apagar não vive aqui: é uma acção sobre a peça, não sobre o formulário, e
// mora no detalhe (como nos outfits), onde o aviso de quantos outfits a usam
// tem a lista deles à vista.
export function PecaForm({
  peca,
  tagsConhecidas = [],
  onGuardar,
  onCancelar,
}: Props) {
  const aEditar = peca !== undefined

  const [foto, setFoto] = useState<Blob | null>(peca?.foto ?? null)
  const [nome, setNome] = useState(peca?.nome ?? '')
  const [categoria, setCategoria] = useState<Categoria>(peca?.categoria ?? 'top')
  const [cor, setCor] = useState(peca?.cor ?? '')
  // Cor guardada que não corresponde a nenhum swatch (ex. "azul-escuro") abre
  // logo em texto livre, já preenchida.
  const [corLivre, setCorLivre] = useState(
    Boolean(peca?.cor?.trim()) && corDoSwatch(peca?.cor ?? '') === undefined,
  )
  const [tecido, setTecido] = useState(peca?.tecido ?? '')
  const [marca, setMarca] = useState(peca?.marca ?? '')
  const [tags, setTags] = useState<string[]>(peca?.tags ?? [])
  const [cuidados, setCuidados] = useState<EscolhasCuidados>(
    peca?.cuidados ?? {},
  )
  const [warmth, setWarmth] = useState<Warmth>(
    peca?.warmth ?? warmthSugerido('top', ''),
  )
  // Depois de o utilizador mexer no warmth, a heurística deixa de o sobrepor.
  const [warmthManual, setWarmthManual] = useState(aEditar)
  const [waterproof, setWaterproof] = useState(peca?.waterproof ?? false)
  const [notas, setNotas] = useState(peca?.notas ?? '')

  const swatchAtivo = corLivre ? undefined : corDoSwatch(cor)
  const universoTags = [
    ...new Set([...TAGS_SUGERIDAS, ...tagsConhecidas, ...tags]),
  ]

  function mudarCategoria(nova: Categoria) {
    setCategoria(nova)
    if (!warmthManual) setWarmth(warmthSugerido(nova, tecido))
  }

  function mudarTecido(novo: string) {
    setTecido(novo)
    if (!warmthManual) setWarmth(warmthSugerido(categoria, novo))
  }

  function escolherSwatch(nomeCor: string) {
    setCorLivre(false)
    // Voltar a tocar no swatch ativo limpa a cor.
    setCor((atual) => (corDoSwatch(atual)?.nome === nomeCor ? '' : nomeCor))
  }

  function abrirCorLivre() {
    // Uma cor de swatch não se arrasta para o campo livre — começa vazio.
    if (!corLivre) setCor((atual) => (corDoSwatch(atual) ? '' : atual))
    setCorLivre(true)
  }

  function alternarTag(tag: string) {
    setTags((atuais) =>
      atuais.includes(tag) ? atuais.filter((t) => t !== tag) : [...atuais, tag],
    )
  }

  /** Uma escolha por família, e tocar na escolhida limpa-a: a etiqueta pode
      não dizer nada sobre esta família. */
  function alternarCuidado(familia: FamiliaCuidado, valor: ValorCuidado) {
    setCuidados((atuais) => ({
      ...atuais,
      [familia]: atuais[familia] === valor ? undefined : valor,
    }))
  }

  function submeter(e: React.FormEvent) {
    e.preventDefault()
    if (!foto) return
    onGuardar({
      foto,
      nome: nome.trim(),
      categoria,
      cor: cor.trim(),
      tecido: tecido.trim(),
      marca: marca.trim(),
      tags,
      cuidados: normalizarCuidados(cuidados),
      warmth,
      waterproof,
      notas: notas.trim(),
    })
  }

  return (
    <form onSubmit={submeter} className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">
          {aEditar ? 'Editar peça' : 'Nova peça'}
        </h1>
        <button type="button" onClick={onCancelar} className="btn-discreto">
          Cancelar
        </button>
      </header>

      <PhotoInput valor={foto} onChange={setFoto} label="Foto da peça" />

      <label className="flex flex-col gap-2">
        <span className="micro">Nome (opcional)</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex. Blusa de seda marfim"
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="micro">Categoria</span>
        <select
          value={categoria}
          onChange={(e) => mudarCategoria(e.target.value as Categoria)}
          className={CAMPO}
        >
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {CATEGORIA_LABELS[c]}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="micro">Cor predominante</legend>
        <div className="flex flex-wrap gap-3">
          {CORES.map((c) => {
            const ativa = swatchAtivo?.nome === c.nome
            return (
              <button
                key={c.nome}
                type="button"
                onClick={() => escolherSwatch(c.nome)}
                aria-pressed={ativa}
                aria-label={c.nome}
                title={c.nome}
                style={{ backgroundColor: c.hex }}
                className={`h-10 w-10 border border-line ${
                  ativa ? 'ring-2 ring-ink ring-offset-2 ring-offset-bg' : ''
                }`}
              />
            )
          })}

          <button
            type="button"
            onClick={abrirCorLivre}
            aria-pressed={corLivre}
            className={`micro flex h-10 items-center gap-1 border border-dashed px-3 transition-colors ${
              corLivre
                ? 'border-ink bg-ink text-bg'
                : 'border-line text-ink hover:bg-ink hover:text-bg'
            }`}
          >
            <Simbolo nome="palette" className="text-[16px]" />
            Outra
          </button>
        </div>

        {corLivre ? (
          <input
            value={cor}
            onChange={(e) => setCor(e.target.value)}
            aria-label="Cor"
            placeholder="Ex. azul-escuro"
            className={CAMPO}
          />
        ) : (
          <p className="micro">{cor || 'Por definir'}</p>
        )}
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="micro">Tecido</span>
        <input
          value={tecido}
          onChange={(e) => mudarTecido(e.target.value)}
          placeholder="Ex. lã, algodão, ganga"
          className={CAMPO}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="micro">Marca</span>
        <input
          value={marca}
          onChange={(e) => setMarca(e.target.value)}
          placeholder="Ex. Uniqlo"
          className={CAMPO}
        />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="micro">Estilo &amp; ocasião</legend>
        <TagChips
          tags={universoTags}
          selecionadas={tags}
          onToggle={alternarTag}
          onAdicionar={(tag) => {
            if (!tags.includes(tag)) setTags((atuais) => [...atuais, tag])
          }}
        />
      </fieldset>

      <section className="flex flex-col gap-5 border-t border-line-2 pt-5">
        <div className="flex flex-col gap-1.5">
          <span className="micro">Cuidados</span>
          <p className="text-[12px] leading-4 text-ink-2">
            Copia os símbolos da etiqueta da peça. Deixa em branco as famílias
            que a etiqueta não referir — toca outra vez para limpar.
          </p>
        </div>

        {FAMILIAS_CUIDADOS.map((familia) => (
          <fieldset key={familia.chave} className="flex flex-col gap-2">
            <legend className="micro">{familia.titulo}</legend>
            <div className="grid grid-cols-2 gap-2">
              {familia.opcoes.map((opcao) => {
                const ativa = cuidados[familia.chave] === opcao.valor
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    aria-pressed={ativa}
                    // O rótulo curto usa abreviaturas e o símbolo `°`; quando
                    // a opção traz `aria`, é essa a versão que se ouve.
                    aria-label={opcao.aria}
                    onClick={() => alternarCuidado(familia.chave, opcao.valor)}
                    className={`flex items-center gap-2.5 border px-2.5 py-2.5 text-left transition-colors ${
                      ativa
                        ? 'border-ink bg-ink text-bg'
                        : 'border-line-2 bg-bg text-ink hover:bg-s-low'
                    }`}
                  >
                    {/* O símbolo já se anuncia sozinho; aqui o rótulo em texto
                        está ao lado, e ouvir as duas coisas seria repetição. */}
                    <span aria-hidden="true" className="shrink-0">
                      <SimboloCuidado
                        familia={familia.chave}
                        valor={opcao.valor}
                        className="text-[26px]"
                      />
                    </span>
                    <span className="text-[11px] leading-[14px] font-medium tracking-[0.04em] uppercase">
                      {opcao.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </section>

      <fieldset className="flex flex-col gap-2">
        <legend className="micro">Warmth (1 fresco → 5 muito quente)</legend>
        <div className="flex">
          {WARMTH_VALORES.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={warmth === v}
              onClick={() => {
                setWarmth(v)
                setWarmthManual(true)
              }}
              className={`-ml-px flex-1 border py-3 text-[17px] leading-none transition-colors first:ml-0 ${
                warmth === v
                  ? 'relative border-ink bg-ink text-bg'
                  : 'border-line-2 bg-bg text-ink hover:bg-s-low'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-ink-2">
          {warmthManual
            ? 'Definido por ti.'
            : 'Sugerido pela categoria e tecido — ajusta se quiseres.'}
        </p>
      </fieldset>

      <div className="flex items-center justify-between gap-3 border border-line-2 bg-s-low px-3 py-3">
        <span className="micro">Impermeável</span>
        <button
          type="button"
          role="switch"
          aria-checked={waterproof}
          aria-label="Impermeável"
          onClick={() => setWaterproof((v) => !v)}
          className={`relative h-7 w-12 shrink-0 border transition ${
            waterproof ? 'border-ink bg-ink' : 'border-line-2 bg-bg'
          }`}
        >
          <span
            className={`absolute top-1 h-5 w-5 transition-all ${
              waterproof ? 'left-6 bg-bg' : 'left-1 bg-ink-3'
            }`}
          />
        </button>
      </div>

      <label className="flex flex-col gap-2">
        <span className="micro">Notas</span>
        <textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          rows={3}
          placeholder="Opcional"
          className={CAMPO}
        />
      </label>

      <button type="submit" disabled={!foto} className="btn-primario">
        {aEditar ? 'Guardar alterações' : 'Adicionar peça'}
      </button>
      {!foto && (
        <p className="-mt-4 text-center text-[12px] text-ink-2">
          Adiciona uma foto para guardar.
        </p>
      )}
    </form>
  )
}
