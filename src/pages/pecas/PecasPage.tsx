import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { EmptyState } from '../../components/EmptyState'
import { FAB } from '../../components/FAB'
import { PecaCard } from '../../components/PecaCard'
import { SearchInput } from '../../components/SearchInput'
import { TagChips } from '../../components/TagChips'
import { outfitsRepo, pecasRepo } from '../../db/repo'
import { normalizar } from '../../lib/texto'
import {
  CATEGORIAS,
  CATEGORIA_LABELS,
  TAGS_SUGERIDAS,
  type Categoria,
  type Peca,
} from '../../types'
import { correspondePeca, tagsDisponiveis, temAlgumaTag } from './filtros'
import { PecaForm, type DadosPeca } from './PecaForm'

type Vista = { tipo: 'lista' } | { tipo: 'form'; peca?: Peca }
type Filtro = Categoria | 'todas'

export function PecasPage() {
  const pecas = useLiveQuery(() => pecasRepo.getAll())
  const outfits = useLiveQuery(() => outfitsRepo.getAll())
  const [vista, setVista] = useState<Vista>({ tipo: 'lista' })
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])

  async function guardar(dados: DadosPeca) {
    const emEdicao = vista.tipo === 'form' ? vista.peca : undefined
    if (emEdicao?.id !== undefined) {
      await pecasRepo.update(emEdicao.id, dados)
    } else {
      await pecasRepo.add({ ...dados, createdAt: new Date() })
    }
    setVista({ tipo: 'lista' })
  }

  async function apagar(peca: Peca) {
    if (peca.id === undefined) return
    const id = peca.id
    // Evita ids pendurados nos outfits que usavam a peça.
    const afetados = (outfits ?? []).filter((o) => o.pecaIds.includes(id))
    for (const outfit of afetados) {
      if (outfit.id === undefined) continue
      await outfitsRepo.update(outfit.id, {
        pecaIds: outfit.pecaIds.filter((pid) => pid !== id),
      })
    }
    await pecasRepo.delete(id)
    setVista({ tipo: 'lista' })
  }

  function alternarTag(tag: string) {
    setTagsAtivas((atuais) =>
      atuais.includes(tag) ? atuais.filter((t) => t !== tag) : [...atuais, tag],
    )
  }

  if (vista.tipo === 'form') {
    const outfitsComPeca =
      vista.peca?.id === undefined
        ? 0
        : (outfits ?? []).filter((o) => o.pecaIds.includes(vista.peca!.id!))
            .length

    return (
      <PecaForm
        key={vista.peca?.id ?? 'nova'}
        peca={vista.peca}
        outfitsComPeca={outfitsComPeca}
        tagsConhecidas={tagsDisponiveis(pecas ?? [], [])}
        onGuardar={guardar}
        onApagar={vista.peca ? () => apagar(vista.peca!) : undefined}
        onCancelar={() => setVista({ tipo: 'lista' })}
      />
    )
  }

  if (!pecas) {
    return <p className="micro py-10 text-center">A carregar…</p>
  }

  const categoriasPresentes = CATEGORIAS.filter((c) =>
    pecas.some((p) => p.categoria === c),
  )
  const tagsCatalogo = tagsDisponiveis(pecas, TAGS_SUGERIDAS)
  const termo = normalizar(busca.trim())

  // Pesquisa e filtros são combináveis: categoria (uma) × tags (uma ou mais).
  const visiveis = pecas.filter(
    (p) =>
      (filtro === 'todas' || p.categoria === filtro) &&
      temAlgumaTag(p, tagsAtivas) &&
      correspondePeca(p, termo),
  )

  const aFiltrar = termo !== '' || filtro !== 'todas' || tagsAtivas.length > 0

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">Peças</h1>
        <p className="micro">
          {pecas.length === 0
            ? 'Catálogo vazio'
            : `${pecas.length} ${pecas.length === 1 ? 'peça' : 'peças'} no catálogo`}
        </p>
      </header>

      {pecas.length === 0 ? (
        <EmptyState
          simbolo="checkroom"
          icone="Catálogo"
          mensagem="O catálogo está vazio"
          detalhe="Adiciona as tuas peças com foto, categoria e warmth para começar a receber sugestões."
          acao={
            <button
              type="button"
              onClick={() => setVista({ tipo: 'form' })}
              className="btn-primario py-2.5"
            >
              Adicionar primeira peça
            </button>
          }
        />
      ) : (
        <>
          <SearchInput
            valor={busca}
            onChange={setBusca}
            placeholder="Nome, cor, marca ou tecido"
          />

          <div className="flex flex-col gap-3">
            <div className="sem-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
              <Chip
                ativo={filtro === 'todas'}
                onClick={() => setFiltro('todas')}
                label="Todas"
              />
              {categoriasPresentes.map((c) => (
                <Chip
                  key={c}
                  ativo={filtro === c}
                  onClick={() => setFiltro(c)}
                  label={CATEGORIA_LABELS[c]}
                />
              ))}
            </div>

            <TagChips
              tags={tagsCatalogo}
              selecionadas={tagsAtivas}
              onToggle={alternarTag}
            />
          </div>

          {visiveis.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-2">
              {aFiltrar
                ? 'Nenhuma peça corresponde a esta pesquisa.'
                : 'Nenhuma peça nesta categoria.'}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {visiveis.map((peca) => (
                <li key={peca.id}>
                  <PecaCard
                    peca={peca}
                    onClick={(p) => setVista({ tipo: 'form', peca: p })}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <FAB onClick={() => setVista({ tipo: 'form' })} label="Adicionar peça" />
    </div>
  )
}

function Chip({
  ativo,
  label,
  onClick,
}: {
  ativo: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`micro shrink-0 border px-3.5 py-1.5 transition-colors ${
        ativo
          ? 'border-ink bg-ink text-bg'
          : 'border-line-2 bg-bg text-ink-2 hover:border-line hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
}
