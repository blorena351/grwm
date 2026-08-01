import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Simbolo } from '../../components/Simbolo'
import { SimboloCuidado } from '../../components/cuidados/SimboloCuidado'
import { descreverOcasioes } from '../../lib/ocasioes'
import { usePhotoUrl } from '../../services/photos'
import { CATEGORIA_LABELS, type Outfit, type Peca } from '../../types'
import { cuidadosPreenchidos } from './cuidados'

interface DadoProps {
  label: string
  children: React.ReactNode
}

/** Linha de dado: micro-label à esquerda, valor à direita. */
function Dado({ label, children }: DadoProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-2 py-2.5">
      <dt className="micro shrink-0">{label}</dt>
      <dd className="min-w-0 text-right text-[14px] leading-5 text-ink">
        {children}
      </dd>
    </div>
  )
}

/** Warmth como no cartão: pontos cheios até ao valor, vazios até 5. */
function Warmth({ valor }: { valor: number }) {
  return (
    <span className="tracking-[0.1em]">
      <span className="text-ink">{'•'.repeat(valor)}</span>
      <span className="text-ink-3">{'•'.repeat(5 - valor)}</span>
      <span className="sr-only">{valor} de 5</span>
    </span>
  )
}

interface LinhaOutfitProps {
  outfit: Outfit
  onAbrir: () => void
}

/** Um outfit onde a peça é usada. Tocar abre esse outfit em /outfits. */
function LinhaOutfit({ outfit, onAbrir }: LinhaOutfitProps) {
  const url = usePhotoUrl(outfit.foto)
  const nPecas = outfit.pecaIds.length

  return (
    <li>
      <button
        type="button"
        onClick={onAbrir}
        className="group flex w-full items-center gap-3 border border-line-2 bg-white p-2 text-left transition-colors hover:border-line hover:bg-ink hover:text-bg"
      >
        <div className="h-16 w-12 shrink-0 overflow-hidden border border-line-2 bg-s-low">
          {url && (
            <img
              src={url}
              alt=""
              className="h-full w-full object-contain"
              loading="lazy"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase">
            {outfit.nome}
          </p>
          <p className="mt-1 truncate text-[12px] leading-4 font-medium tracking-[0.05em] uppercase opacity-70">
            {nPecas} {nPecas === 1 ? 'peça' : 'peças'} ·{' '}
            {descreverOcasioes(outfit.ocasioes ?? [])}
          </p>
        </div>

        <Simbolo nome="arrow_forward" className="shrink-0 text-[18px]" />
      </button>
    </li>
  )
}

interface Props {
  peca: Peca
  /** Outfits que usam esta peça, já resolvidos pela página. */
  outfits: Outfit[]
  /** Quantas vezes a peça foi vestida (ver `vezesVestida` em `usos.ts`). */
  vezesVestida: number
  onEditar: () => void
  onApagar: () => void
  onAbrirOutfit: (id: number) => void
  onVoltar: () => void
}

export function PecaDetalhe({
  peca,
  outfits,
  vezesVestida,
  onEditar,
  onApagar,
  onAbrirOutfit,
  onVoltar,
}: Props) {
  const url = usePhotoUrl(peca.foto)
  const [aConfirmarApagar, setAConfirmarApagar] = useState(false)
  const cuidados = cuidadosPreenchidos(peca.cuidados)
  // Sem nome, a categoria é o melhor identificador que temos (como no cartão).
  const titulo = peca.nome?.trim() || CATEGORIA_LABELS[peca.categoria]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center justify-between gap-3 border-b border-line-2 pb-4">
        <button
          type="button"
          onClick={onVoltar}
          className="micro flex items-center gap-1 transition-colors hover:text-ink"
        >
          <Simbolo nome="arrow_back" className="text-[18px]" />
          Peças
        </button>

        <button type="button" onClick={onEditar} className="btn-secundario py-2">
          <Simbolo nome="edit" className="text-[16px]" />
          Editar
        </button>
      </header>

      {/* Detalhe é a cores: aqui a cor da peça é informação. */}
      <div className="aspect-[3/4] w-full overflow-hidden border border-line-2 bg-s-low">
        {url && (
          <img src={url} alt={titulo} className="h-full w-full object-contain" />
        )}
      </div>

      <h1 className="titulo-pagina">{titulo}</h1>

      <dl className="flex flex-col">
        <Dado label="Categoria">{CATEGORIA_LABELS[peca.categoria]}</Dado>
        <Dado label="Cor">{peca.cor || '—'}</Dado>
        <Dado label="Tecido">{peca.tecido || '—'}</Dado>
        <Dado label="Marca">{peca.marca || '—'}</Dado>
        <Dado label="Warmth">
          <Warmth valor={peca.warmth} />
        </Dado>
        <Dado label="Impermeável">{peca.waterproof ? 'Sim' : 'Não'}</Dado>
      </dl>

      {peca.tags.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="micro">Estilo &amp; ocasião</span>
          <div className="flex flex-wrap gap-2">
            {peca.tags.map((tag) => (
              <span
                key={tag}
                className="micro border border-line-2 px-3 py-1.5 text-ink-2"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Depois da identidade da peça (foto, nome, ficha, tags) e antes das
          notas e dos outfits: os cuidados são consulta frequente — "posso
          meter isto na máquina a 40?" — mas quem abre a peça procura primeiro
          reconhecê-la. Fica a um scroll curto, logo abaixo do tecido, que é o
          dado com que se lê. */}
      <section className="flex flex-col gap-3 border-t border-line-2 pt-5">
        <h2 className="micro">Cuidados</h2>

        {cuidados.length === 0 ? (
          <p className="text-[13px] leading-relaxed text-ink-2">
            Sem símbolos da etiqueta.{' '}
            <button
              type="button"
              onClick={onEditar}
              className="btn-discreto text-ink"
            >
              Copiar da etiqueta
            </button>
          </p>
        ) : (
          <ul className="flex flex-wrap gap-x-3 gap-y-4">
            {cuidados.map(({ familia, valor, label }) => (
              <li
                key={familia}
                className="flex w-[96px] flex-col items-center gap-1.5 text-center"
              >
                {/* O rótulo está aqui por baixo — o símbolo não se anuncia
                    outra vez. */}
                <span aria-hidden="true" className="text-ink">
                  <SimboloCuidado
                    familia={familia}
                    valor={valor}
                    className="text-[34px]"
                  />
                </span>
                <span className="text-[11px] leading-[14px] font-medium tracking-[0.04em] text-ink-2 uppercase">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {peca.notas?.trim() && (
        <div className="flex flex-col gap-2">
          <span className="micro">Notas</span>
          <p className="text-[14px] leading-relaxed whitespace-pre-line text-ink-2">
            {peca.notas}
          </p>
        </div>
      )}

      <section className="flex flex-col gap-3 border-t border-line-2 pt-5">
        <h2 className="micro">Usada nestes outfits · {outfits.length}</h2>

        {outfits.length > 0 && (
          <p className="text-[13px] text-ink-2">
            {vezesVestida === 0
              ? 'Ainda não vestiste nenhum destes outfits.'
              : `Vestiste-a ${vezesVestida} ${
                  vezesVestida === 1 ? 'vez' : 'vezes'
                }.`}
          </p>
        )}

        {outfits.length === 0 ? (
          <div className="flex flex-col items-start gap-3 border border-dashed border-line-2 bg-s-low px-4 py-6">
            <p className="text-[14px] leading-6 text-ink">
              Esta peça ainda não está em nenhum outfit.
            </p>
            <p className="text-[13px] leading-relaxed text-ink-2">
              Só as peças que fazem parte de um outfit podem ser propostas de
              manhã — junta-a a um conjunto para ela entrar nas sugestões.
            </p>
            <Link to="/outfits" className="btn-secundario py-2.5">
              Ir para Outfits
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {outfits.map((outfit) => (
              <LinhaOutfit
                key={outfit.id}
                outfit={outfit}
                onAbrir={() => {
                  if (outfit.id !== undefined) onAbrirOutfit(outfit.id)
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {aConfirmarApagar ? (
        <div className="flex flex-col gap-3 border border-ink bg-ink p-4 text-bg">
          <p className="text-[20px] leading-tight font-semibold tracking-[-0.01em] uppercase">
            Apagar esta peça?
          </p>
          <p className="text-[13px] leading-relaxed text-s-high">
            {outfits.length > 0
              ? `Está em ${outfits.length} ${
                  outfits.length === 1 ? 'outfit' : 'outfits'
                } — será removida ${
                  outfits.length === 1 ? 'desse outfit' : 'desses outfits'
                }.`
              : 'Esta acção não pode ser desfeita.'}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAConfirmarApagar(false)}
              className="flex-1 border border-bg px-4 py-2.5 text-[12px] leading-4 font-medium tracking-[0.05em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink"
            >
              Manter
            </button>
            <button
              type="button"
              onClick={onApagar}
              className="flex-1 border border-bg bg-bg px-4 py-2.5 text-[12px] leading-4 font-semibold tracking-[0.05em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg"
            >
              Apagar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAConfirmarApagar(true)}
          className="btn-discreto self-center text-ink"
        >
          Apagar peça
        </button>
      )}
    </div>
  )
}
