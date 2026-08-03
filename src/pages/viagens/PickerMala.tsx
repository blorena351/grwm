import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { EmptyState } from '../../components/EmptyState'
import { PecaCard } from '../../components/PecaCard'
import { SearchInput } from '../../components/SearchInput'
import { Simbolo } from '../../components/Simbolo'
import { categoriasRepo } from '../../db/repo'
import { nomeCategoria } from '../../lib/categorias'
import { normalizar } from '../../lib/texto'
import type { Peca } from '../../types'

interface Props {
  /** Catálogo completo. */
  pecas: Peca[]
  /** Ids já na checklist da mala. */
  naMala: number[]
  /** Ids propostos pelo plano — vão sempre na mala, não se tiram aqui. */
  doPlano: number[]
  onJuntar: (pecaId: number) => void
  onTirar: (pecaId: number) => void
  onFechar: () => void
}

/** Picker para juntar (ou tirar) peças da mala à mão. */
export function PickerMala({
  pecas,
  naMala,
  doPlano,
  onJuntar,
  onTirar,
  onFechar,
}: Props) {
  // Tabela minúscula de rótulos, lida aqui em vez de atravessar o
  // `ViagemDetalhe` e a `ViagensPage` por prop.
  const categorias = useLiveQuery(() => categoriasRepo.getAll()) ?? []
  const [busca, setBusca] = useState('')

  const termo = normalizar(busca.trim())
  const visiveis = termo
    ? pecas.filter((peca) =>
        normalizar(
          [
            peca.nome ?? '',
            // O nome que o utilizador deu ("Polo"), com a base como rede.
            nomeCategoria(peca, categorias),
            peca.marca,
            peca.tecido,
          ].join(' '),
        ).includes(termo),
      )
    : pecas

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-4 border-b border-line-2 pb-5">
        <button
          type="button"
          onClick={onFechar}
          className="micro flex items-center gap-1.5 self-start text-ink"
        >
          <Simbolo nome="arrow_back" className="text-[18px]" />
          Mala
        </button>

        <div className="flex items-end justify-between gap-3">
          <h1 className="titulo-pagina">Adicionar item</h1>
          <button
            type="button"
            onClick={onFechar}
            className="btn-primario shrink-0 py-2.5"
          >
            Concluir
          </button>
        </div>

        <p className="text-[13px] leading-relaxed text-ink-2">
          Toca para juntar à mala. As peças propostas pelo plano já vão na mala e
          não se tiram aqui.
        </p>
      </header>

      <SearchInput
        valor={busca}
        onChange={setBusca}
        placeholder="Pesquisar peça"
      />

      {visiveis.length === 0 ? (
        <EmptyState
          simbolo="search_off"
          mensagem="Nenhuma peça encontrada"
          detalhe="Tenta outro nome, marca ou tecido."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {visiveis.map((peca) => {
            const id = peca.id
            const dentro = id !== undefined && naMala.includes(id)
            const fixa = id !== undefined && doPlano.includes(id)

            return (
              <li key={id}>
                <PecaCard
                  peca={peca}
                  selecionada={dentro}
                  // Peças do plano ficam sem acção: tirá-las não pegava, a
                  // sugestão volta a pô-las na mala.
                  onClick={
                    fixa || id === undefined
                      ? undefined
                      : () => (dentro ? onTirar(id) : onJuntar(id))
                  }
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
