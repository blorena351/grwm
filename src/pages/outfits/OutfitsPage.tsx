import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { EmptyState } from '../../components/EmptyState'
import { FAB } from '../../components/FAB'
import { OutfitCard } from '../../components/OutfitCard'
import { SearchInput } from '../../components/SearchInput'
import { TagChips } from '../../components/TagChips'
import { outfitsRepo, pecasRepo } from '../../db/repo'
import { normalizar } from '../../lib/texto'
import type { Outfit, Peca } from '../../types'
import { correspondeOutfit, ordenarOutfits, tagsDoOutfit } from './filtros'
import { OutfitDetalhe } from './OutfitDetalhe'
import { OutfitForm, type DadosOutfit } from './OutfitForm'

type Vista =
  | { tipo: 'lista' }
  | { tipo: 'form'; id?: number }
  | { tipo: 'detalhe'; id: number }

export function OutfitsPage() {
  const outfits = useLiveQuery(() => outfitsRepo.getAll())
  const pecas = useLiveQuery(() => pecasRepo.getAll())
  const [vista, setVista] = useState<Vista>({ tipo: 'lista' })
  const [busca, setBusca] = useState('')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])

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
    outfits.filter((o) => {
      const suas = pecasDo(o)
      if (!correspondeOutfit(o, suas, termo)) return false
      if (tagsAtivas.length === 0) return true
      const tags = tagsDoOutfit(suas)
      return tagsAtivas.some((t) => tags.includes(t))
    }),
  )

  const aFiltrar = termo !== '' || tagsAtivas.length > 0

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

          {visiveis.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-2">
              {aFiltrar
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
