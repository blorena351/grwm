import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Chip } from '../../components/Chip'
import { PecaCard } from '../../components/PecaCard'
import { SearchInput } from '../../components/SearchInput'
import { TagChips } from '../../components/TagChips'
import { categoriasRepo } from '../../db/repo'
import { categoriasEmUso, chaveCategoria } from '../../lib/categorias'
import { correspondePeca } from '../../lib/pecas'
import { normalizar } from '../../lib/texto'
import type { Peca } from '../../types'

/** `todas` ou a `chave` de uma opção (`base:tshirt` / `custom:3`). */
type Filtro = string

interface Props {
  /** Catálogo completo. */
  pecas: Peca[]
  selecionados: number[]
  onToggle: (id: number) => void
}

/** Seleção múltipla de peças do catálogo, pesquisável e filtrável. */
export function PecaPicker({ pecas, selecionados, onToggle }: Props) {
  // As categorias do utilizador leem-se aqui, e não por prop: é uma tabela
  // minúscula de rótulos, e passá-la por prop obrigava a mexer no
  // `OutfitForm` e na `OutfitsPage` — páginas de outra feature — só para
  // atravessar um valor.
  const categorias = useLiveQuery(() => categoriasRepo.getAll()) ?? []
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [tagsAtivas, setTagsAtivas] = useState<string[]>([])

  const termo = normalizar(busca.trim())
  const chipsCategoria = categoriasEmUso(pecas, categorias)
  const tagsCatalogo = [...new Set(pecas.flatMap((p) => p.tags))]

  const visiveis = pecas.filter((peca) => {
    if (filtro !== 'todas' && chaveCategoria(peca, categorias) !== filtro)
      return false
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
        placeholder="Nome, marca ou tecido"
      />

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
