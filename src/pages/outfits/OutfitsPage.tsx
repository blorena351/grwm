import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Chip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { FAB } from '../../components/FAB'
import { OutfitCard } from '../../components/OutfitCard'
import { SearchInput } from '../../components/SearchInput'
import { Simbolo } from '../../components/Simbolo'
import { TagChips } from '../../components/TagChips'
import { outfitsRepo, pecasRepo } from '../../db/repo'
import { descreverOcasioes } from '../../lib/ocasioes'
import { normalizar } from '../../lib/texto'
import { OCASIAO_LABELS, OCASIOES, type Outfit, type Peca } from '../../types'
import {
  correspondeOutfit,
  filtrarPorOcasiao,
  ordenarOutfits,
  semOcasiao,
  tagsDoOutfit,
  type FiltroOcasiao,
} from './filtros'
import { OutfitDetalhe } from './OutfitDetalhe'
import { OutfitForm, type DadosOutfit } from './OutfitForm'

type Vista =
  | { tipo: 'lista' }
  | { tipo: 'form'; id?: number }
  | { tipo: 'detalhe'; id: number }

/** Outfit a abrir vindo de outra página (`navigate('/outfits', { state })`). */
function outfitPedido(state: unknown): number | undefined {
  const id = (state as { outfitId?: unknown } | null)?.outfitId
  return typeof id === 'number' ? id : undefined
}

export function OutfitsPage() {
  const outfits = useLiveQuery(() => outfitsRepo.getAll())
  const pecas = useLiveQuery(() => pecasRepo.getAll())
  const location = useLocation()
  const navigate = useNavigate()
  const [vista, setVista] = useState<Vista>({ tipo: 'lista' })
  const [busca, setBusca] = useState('')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])
  const [filtroOcasiao, setFiltroOcasiao] = useState<FiltroOcasiao>(null)
  const [avisoDispensado, setAvisoDispensado] = useState(false)

  // O detalhe da peça manda abrir um outfit por state do router. O state é
  // consumido de imediato: sem isto, um refresh (o browser guarda o state da
  // entrada do histórico) ou um regresso à tab reabriria o detalhe sozinho.
  const pedido = outfitPedido(location.state)
  useEffect(() => {
    if (pedido === undefined) return
    setVista({ tipo: 'detalhe', id: pedido })
    navigate(location.pathname, { replace: true, state: null })
  }, [pedido, location.pathname, navigate])

  const porId = new Map<number, Peca>(
    (pecas ?? [])
      .filter((p): p is Peca & { id: number } => p.id !== undefined)
      .map((p) => [p.id, p]),
  )

  /** Peças de um outfit, ignorando ids que já não existem no catálogo. */
  const pecasDo = (outfit: Outfit): Peca[] =>
    outfit.pecaIds
      .map((id) => porId.get(id))
      .filter((p): p is Peca => p !== undefined)

  async function guardar(dados: DadosOutfit) {
    const id = vista.tipo === 'form' ? vista.id : undefined
    if (id !== undefined) {
      await outfitsRepo.update(id, dados)
      setVista({ tipo: 'detalhe', id })
    } else {
      await outfitsRepo.add({ ...dados, createdAt: new Date() })
      setVista({ tipo: 'lista' })
    }
  }

  async function apagar(id: number) {
    await outfitsRepo.delete(id)
    setVista({ tipo: 'lista' })
  }

  async function alternarFavorito(outfit: Outfit) {
    if (outfit.id === undefined) return
    await outfitsRepo.toggleFavorito(outfit.id)
  }

  function alternarTag(tag: string) {
    setTagsAtivas((atuais) =>
      atuais.includes(tag) ? atuais.filter((t) => t !== tag) : [...atuais, tag],
    )
  }

  /** O filtro de ocasião é de escolha única: tocar no ativo limpa-o. */
  function alternarFiltroOcasiao(filtro: Exclude<FiltroOcasiao, null>) {
    setFiltroOcasiao((atual) => (atual === filtro ? null : filtro))
  }

  if (!outfits || !pecas) {
    return <p className="micro py-10 text-center">A carregar…</p>
  }

  if (vista.tipo === 'form') {
    const emEdicao = outfits.find((o) => o.id === vista.id)
    return (
      <OutfitForm
        key={vista.id ?? 'novo'}
        outfit={emEdicao}
        pecas={pecas}
        onGuardar={guardar}
        onCancelar={() =>
          setVista(
            vista.id === undefined
              ? { tipo: 'lista' }
              : { tipo: 'detalhe', id: vista.id },
          )
        }
      />
    )
  }

  const aberto =
    vista.tipo === 'detalhe'
      ? outfits.find((o) => o.id === vista.id)
      : undefined

  if (aberto?.id !== undefined) {
    const id = aberto.id
    return (
      <OutfitDetalhe
        outfit={aberto}
        pecas={pecasDo(aberto)}
        onEditar={() => setVista({ tipo: 'form', id })}
        onApagar={() => apagar(id)}
        onToggleFavorito={() => alternarFavorito(aberto)}
        onVoltar={() => setVista({ tipo: 'lista' })}
      />
    )
  }

  const termo = normalizar(busca.trim())
  // O universo de tags do catálogo é o das peças que compõem os outfits.
  const tagsCatalogo = [
    ...new Set(outfits.flatMap((o) => tagsDoOutfit(pecasDo(o)))),
  ]

  const visiveis = ordenarOutfits(
    filtrarPorOcasiao(outfits, filtroOcasiao).filter((o) => {
      const suas = pecasDo(o)
      if (!correspondeOutfit(o, suas, termo)) return false
      if (tagsAtivas.length === 0) return true
      const tags = tagsDoOutfit(suas)
      return tagsAtivas.some((t) => tags.includes(t))
    }),
  )

  const aFiltrar = termo !== '' || tagsAtivas.length > 0 || filtroOcasiao !== null
  const porMarcar = outfits.filter(semOcasiao).length
  // Filtrar por uma ocasião traz também os que não têm nenhuma marcada.
  const semOcasiaoVisiveis =
    filtroOcasiao !== null && filtroOcasiao !== 'por-marcar'
      ? visiveis.filter(semOcasiao).length
      : 0

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">Outfits</h1>
        <p className="micro">
          {outfits.length === 0
            ? 'Ainda sem outfits'
            : `${outfits.length} ${outfits.length === 1 ? 'outfit' : 'outfits'}`}
        </p>
      </header>

      {pecas.length === 0 ? (
        <EmptyState
          simbolo="checkroom"
          icone="Peças"
          mensagem="Primeiro, o catálogo de peças"
          detalhe="Um outfit é feito de peças — adiciona algumas ao catálogo para poderes montar conjuntos."
          acao={
            <Link to="/pecas" className="btn-primario inline-block py-2.5">
              Ir para Peças
            </Link>
          }
        />
      ) : outfits.length === 0 ? (
        <EmptyState
          simbolo="style"
          icone="Outfits"
          mensagem="Ainda não há outfits"
          detalhe="Junta peças do catálogo num outfit para o motor de sugestão o poder propor."
          acao={
            <button
              type="button"
              onClick={() => setVista({ tipo: 'form' })}
              className="btn-primario py-2.5"
            >
              Criar primeiro outfit
            </button>
          }
        />
      ) : (
        <>
          {porMarcar > 0 && !avisoDispensado && (
            <div className="flex items-center gap-3 border border-line-2 px-3 py-2.5">
              <p className="min-w-0 flex-1 text-[12px] leading-4 text-ink-2">
                <span className="font-medium tracking-[0.05em] text-ink uppercase">
                  {porMarcar}{' '}
                  {porMarcar === 1
                    ? 'outfit sem ocasião'
                    : 'outfits sem ocasião'}
                </span>{' '}
                — marca-os para receberes propostas mais certeiras.
              </p>
              <button
                type="button"
                onClick={() => setFiltroOcasiao('por-marcar')}
                className="btn-discreto shrink-0"
              >
                Ver
              </button>
              <button
                type="button"
                onClick={() => setAvisoDispensado(true)}
                aria-label="Dispensar aviso"
                className="flex h-7 w-7 shrink-0 items-center justify-center border border-line-2 text-ink-2 transition-colors hover:bg-ink hover:text-bg"
              >
                <Simbolo nome="close" className="text-[16px]" />
              </button>
            </div>
          )}

          <SearchInput
            valor={busca}
            onChange={setBusca}
            placeholder="Outfit ou peça"
          />

          {tagsCatalogo.length > 0 && (
            <TagChips
              tags={tagsCatalogo}
              selecionadas={tagsAtivas}
              onToggle={alternarTag}
            />
          )}

          <div className="flex flex-col gap-2">
            <span className="micro">Ocasião</span>
            <div className="flex flex-wrap gap-2">
              {OCASIOES.map((ocasiao) => (
                <Chip
                  key={ocasiao}
                  label={OCASIAO_LABELS[ocasiao]}
                  selecionado={filtroOcasiao === ocasiao}
                  onClick={() => alternarFiltroOcasiao(ocasiao)}
                />
              ))}
              {(porMarcar > 0 || filtroOcasiao === 'por-marcar') && (
                <Chip
                  label={`Por marcar · ${porMarcar}`}
                  selecionado={filtroOcasiao === 'por-marcar'}
                  onClick={() => alternarFiltroOcasiao('por-marcar')}
                />
              )}
            </div>
            {semOcasiaoVisiveis > 0 && (
              <p className="text-[12px] leading-4 text-ink-2">
                Inclui {semOcasiaoVisiveis}{' '}
                {semOcasiaoVisiveis === 1
                  ? 'outfit sem ocasião marcada, que serve'
                  : 'outfits sem ocasião marcada, que servem'}{' '}
                para todas.
              </p>
            )}
          </div>

          {visiveis.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-2">
              {filtroOcasiao === 'por-marcar'
                ? 'Já não há outfits por marcar.'
                : aFiltrar
                  ? 'Nenhum outfit corresponde a esta pesquisa.'
                  : 'Nenhum outfit para mostrar.'}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {visiveis.map((outfit) => (
                <li key={outfit.id}>
                  <OutfitCard
                    outfit={outfit}
                    pecas={pecasDo(outfit)}
                    onClick={(o) => {
                      if (o.id !== undefined)
                        setVista({ tipo: 'detalhe', id: o.id })
                    }}
                    onToggleFavorito={alternarFavorito}
                    acoes={
                      <span className="micro min-w-0 truncate">
                        {descreverOcasioes(outfit.ocasioes ?? [])}
                      </span>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {pecas.length > 0 && (
        <FAB onClick={() => setVista({ tipo: 'form' })} label="Criar outfit" />
      )}
    </div>
  )
}
