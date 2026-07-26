import { useState } from 'react'
import { PecaCard } from '../../components/PecaCard'
import { SearchInput } from '../../components/SearchInput'
import { TagChips } from '../../components/TagChips'
import { normalizar } from '../../lib/texto'
import {
  CATEGORIAS,
  CATEGORIA_LABELS,
  type Categoria,
  type Peca,
} from '../../types'
import { correspondePeca } from './filtros'

type Filtro = Categoria | 'todas'

interface Props {
  /** Catálogo completo. */
  pecas: Peca[]
  selecionados: number[]
  onToggle: (id: number) => void
}

/** Seleção múltipla de peças do catálogo, pesquisável e filtrável. */
export function PecaPicker({ pecas, selecionados, onToggle }: Props) {
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])

  const termo = normalizar(busca.trim())
  const categoriasPresentes = CATEGORIAS.filter((c) =>
    pecas.some((p) => p.categoria === c),
  )
  const tagsCatalogo = [...new Set(pecas.flatMap((p) => p.tags))]

  const visiveis = pecas.filter((peca) => {
    if (filtro !== 'todas' && peca.categoria !== filtro) return false
    if (tagsAtivas.length > 0 && !tagsAtivas.some((t) => peca.tags.includes(t)))
      return false
    return correspondePeca(peca, termo)
  })

  function alternarTag(tag: string) {
    setTagsAtivas((atuais) =>
      atuais.includes(tag) ? atuais.filter((t) => t !== tag) : [...atuais, tag],
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="micro">Peças</span>
        <span className="micro">
          {selecionados.length} selecionada{selecionados.length === 1 ? '' : 's'}
        </span>
      </div>

      <SearchInput
        valor={busca}
        onChange={setBusca}
        placeholder="Nome, cor, marca ou tecido"
      />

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

      {tagsCatalogo.length > 0 && (
        <TagChips
          tags={tagsCatalogo}
          selecionadas={tagsAtivas}
          onToggle={alternarTag}
        />
      )}

      {visiveis.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-ink-2">
          Nenhuma peça encontrada.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {visiveis.map((peca) => (
            <li key={peca.id}>
              <PecaCard
                peca={peca}
                selecionada={
                  peca.id !== undefined && selecionados.includes(peca.id)
                }
                onClick={(p) => {
                  if (p.id !== undefined) onToggle(p.id)
                }}
              />
            </li>
          ))}
        </ul>
      )}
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
