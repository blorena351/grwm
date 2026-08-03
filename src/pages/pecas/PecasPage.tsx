import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Chip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { FAB } from '../../components/FAB'
import { PecaCard } from '../../components/PecaCard'
import { SearchInput } from '../../components/SearchInput'
import { TagChips } from '../../components/TagChips'
import {
  categoriasRepo,
  checkinsRepo,
  outfitsRepo,
  pecasRepo,
} from '../../db/repo'
import { normalizar } from '../../lib/texto'
import { TAGS_SUGERIDAS, type Categoria } from '../../types'
import { categoriasEmUso, chaveCategoria } from '../../lib/categorias'
import { correspondeBusca, tagsDisponiveis, temAlgumaTag } from './filtros'
import { PecaDetalhe } from './PecaDetalhe'
import { PecaForm, type DadosPeca } from './PecaForm'
import { outfitsComPeca, vezesVestida } from './usos'
import { warmthSugerido } from './warmth'

// Ver e editar são ecrãs distintos: tocar num cartão abre o detalhe (onde se
// vê em que outfits a peça está a ser usada), e é de lá que se edita.
type Vista =
  | { tipo: 'lista' }
  | { tipo: 'detalhe'; id: number }
  | { tipo: 'form'; id?: number }
/** `todas` ou a `chave` de uma opção (`base:tshirt` / `custom:3`). */
type Filtro = string

export function PecasPage() {
  const pecas = useLiveQuery(() => pecasRepo.getAll())
  const outfits = useLiveQuery(() => outfitsRepo.getAll())
  const checkins = useLiveQuery(() => checkinsRepo.getAll())
  const categorias = useLiveQuery(() => categoriasRepo.getAll())
  const navigate = useNavigate()
  const [vista, setVista] = useState<Vista>({ tipo: 'lista' })
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])

  /** Cria a categoria pedida no formulário e devolve o id, para o formulário
      a deixar escolhida na peça que está a ser criada. */
  async function criarCategoria(nome: string, base: Categoria) {
    return categoriasRepo.add({ nome, base })
  }

  async function guardar(dados: DadosPeca) {
    const id = vista.tipo === 'form' ? vista.id : undefined
    // O warmth deixou de se preencher à mão: é sempre derivado da categoria e
    // do tecido, aqui, no momento de guardar. O motor continua a recebê-lo tal
    // como antes — o que muda é quem o escreve. Numa peça migrada da v3, o
    // valor antigo (que pode ter sido afinado à mão) só é substituído quando
    // ela passa por aqui, ou seja, quando for editada e guardada.
    const warmth = warmthSugerido(dados.categoria, dados.tecido)
    if (id !== undefined) {
      // `cuidados: undefined` é intencional: o Dexie apaga a propriedade, e é
      // assim que se limpa uma família (ou todas) numa peça já guardada. O
      // mesmo vale para `categoriaId`: voltar a uma categoria da app tem de
      // apagar o id, senão a peça continuava a mostrar-se pelo nome antigo.
      await pecasRepo.update(id, { ...dados, warmth })
      setVista({ tipo: 'detalhe', id })
    } else {
      const { cuidados, categoriaId, ...resto } = dados
      await pecasRepo.add({
        ...resto,
        warmth,
        // Numa peça nova, sem cuidados o campo nem chega a existir.
        ...(cuidados ? { cuidados } : {}),
        ...(categoriaId !== undefined ? { categoriaId } : {}),
        createdAt: new Date(),
      })
      setVista({ tipo: 'lista' })
    }
  }

  async function apagar(id: number) {
    // Evita ids pendurados nos outfits que usavam a peça.
    for (const outfit of outfitsComPeca(outfits ?? [], id)) {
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

  if (!pecas || !outfits || !checkins || !categorias) {
    return <p className="micro py-10 text-center">A carregar…</p>
  }

  if (vista.tipo === 'form') {
    return (
      <PecaForm
        key={vista.id ?? 'nova'}
        peca={pecas.find((p) => p.id === vista.id)}
        categorias={categorias}
        tagsConhecidas={tagsDisponiveis(pecas, [])}
        onCriarCategoria={criarCategoria}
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

  const aberta =
    vista.tipo === 'detalhe' ? pecas.find((p) => p.id === vista.id) : undefined

  if (aberta?.id !== undefined) {
    const id = aberta.id
    return (
      <PecaDetalhe
        peca={aberta}
        categorias={categorias}
        outfits={outfitsComPeca(outfits, id)}
        vezesVestida={vezesVestida(checkins, outfits, id)}
        onEditar={() => setVista({ tipo: 'form', id })}
        onApagar={() => apagar(id)}
        // O outfit abre na sua própria página — é lá que ele se edita, se
        // apaga e se marca como favorito.
        onAbrirOutfit={(outfitId) =>
          navigate('/outfits', { state: { outfitId } })
        }
        onVoltar={() => setVista({ tipo: 'lista' })}
      />
    )
  }

  // Bases com peças + todas as do utilizador (mesmo vazias: uma categoria
  // acabada de criar tem de aparecer no filtro).
  const chipsCategoria = categoriasEmUso(pecas, categorias)
  const tagsCatalogo = tagsDisponiveis(pecas, TAGS_SUGERIDAS)
  const termo = normalizar(busca.trim())

  // Pesquisa e filtros são combináveis: categoria (uma) × tags (uma ou mais).
  // A comparação é sempre pela `chave` resolvida, nunca por `peca.categoria`:
  // uma peça com `categoriaId` órfão tem de continuar a aparecer na base.
  const visiveis = pecas.filter(
    (p) =>
      (filtro === 'todas' || chaveCategoria(p, categorias) === filtro) &&
      temAlgumaTag(p, tagsAtivas) &&
      correspondeBusca(p, termo, categorias),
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
          detalhe="Adiciona as tuas peças com foto, categoria e tecido para começar a receber sugestões."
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
            placeholder="Nome, marca, tecido ou categoria"
          />

          <div className="flex flex-col gap-3">
            <div className="sem-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
              <Chip
                selecionado={filtro === 'todas'}
                onClick={() => setFiltro('todas')}
                label="Todas"
              />
              {chipsCategoria.map((o) => (
                <Chip
                  key={o.chave}
                  selecionado={filtro === o.chave}
                  onClick={() => setFiltro(o.chave)}
                  label={o.label}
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
                    onClick={(p) => {
                      if (p.id !== undefined)
                        setVista({ tipo: 'detalhe', id: p.id })
                    }}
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
