import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { categoriasRepo, pecasRepo } from '../../db/repo'
import { nomeDisponivel } from '../../lib/categorias'
import { CATEGORIA_LABELS, type CategoriaCustom } from '../../types'

/** Porque é que uma categoria recusou o nome novo — a razão tem de aparecer,
    senão o botão parece avariado. */
function recusaDe(
  limpo: string,
  outras: CategoriaCustom[],
): string | null {
  if (limpo === '') return 'Escreve o nome da categoria.'
  // Contra uma lista vazia só sobra a colisão com um rótulo da app.
  if (!nomeDisponivel(limpo, [])) {
    return `«${limpo}» já é uma categoria da app.`
  }
  if (!nomeDisponivel(limpo, outras)) {
    return `Já tens uma categoria chamada «${limpo}».`
  }
  return null
}

export function Categorias() {
  const categorias = useLiveQuery(() => categoriasRepo.getAll())
  const pecas = useLiveQuery(() => pecasRepo.getAll())
  const [aRenomear, setARenomear] = useState<number | null>(null)
  const [rascunho, setRascunho] = useState('')
  const [recusa, setRecusa] = useState<string | null>(null)
  const [aApagar, setAApagar] = useState<number | null>(null)

  function abrirRenomear(categoria: CategoriaCustom) {
    setAApagar(null)
    setARenomear(categoria.id ?? null)
    setRascunho(categoria.nome)
    setRecusa(null)
  }

  function fecharRenomear() {
    setARenomear(null)
    setRascunho('')
    setRecusa(null)
  }

  async function guardarNome(id: number) {
    const limpo = rascunho.trim()
    // A lista de comparação vai **sem** a categoria que está a ser editada:
    // senão ela colidia consigo própria e nunca se conseguia corrigir um
    // acento.
    const outras = (categorias ?? []).filter((c) => c.id !== id)
    const problema = recusaDe(limpo, outras)
    if (problema) {
      setRecusa(problema)
      return
    }
    await categoriasRepo.update(id, { nome: limpo })
    fecharRenomear()
  }

  async function apagar(id: number) {
    await categoriasRepo.remover(id)
    setAApagar(null)
  }

  return (
    <section className="flex flex-col gap-4 border-t border-line-2 pt-6">
      <h2 className="micro text-ink">Categorias</h2>

      <p className="text-[13px] leading-relaxed text-ink-2">
        As categorias que criaste para lá das que a app já traz. O nome é o que
        aparece no detalhe da peça, nos filtros do catálogo e na pesquisa.
      </p>

      {categorias === undefined || pecas === undefined ? (
        <p className="text-[13px] leading-relaxed text-ink-2">A carregar…</p>
      ) : categorias.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-ink-2">
          Ainda não criaste nenhuma. Criam-se no formulário de uma peça, em
          «Nova categoria», onde também escolhes com qual das categorias da app
          se parece.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {categorias.map((categoria) => {
            const id = categoria.id
            if (id === undefined) return null
            const nPecas = pecas.filter((p) => p.categoriaId === id).length
            const base = CATEGORIA_LABELS[categoria.base]

            if (aApagar === id) {
              return (
                <li key={id} className="flex flex-col gap-3 bg-ink p-4 text-bg">
                  <p className="text-[14px] leading-5 font-semibold tracking-[0.1em] uppercase">
                    Apagar «{categoria.nome}»?
                  </p>
                  <p className="text-[13px] leading-relaxed text-bg/70">
                    {nPecas === 0
                      ? 'Não está a ser usada por nenhuma peça.'
                      : `${nPecas} ${nPecas === 1 ? 'peça' : 'peças'} ${
                          nPecas === 1 ? 'usa' : 'usam'
                        } esta categoria. ${
                          nPecas === 1 ? 'Não é apagada' : 'Não são apagadas'
                        } — ${
                          nPecas === 1 ? 'volta' : 'voltam'
                        } a mostrar-se como «${base}».`}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAApagar(null)}
                      className="flex-1 border border-bg px-4 py-2.5 text-[12px] leading-4 font-medium tracking-[0.05em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink"
                    >
                      Manter
                    </button>
                    <button
                      type="button"
                      onClick={() => void apagar(id)}
                      className="flex-1 border border-bg bg-bg px-4 py-2.5 text-[12px] leading-4 font-semibold tracking-[0.05em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg"
                    >
                      Apagar
                    </button>
                  </div>
                </li>
              )
            }

            if (aRenomear === id) {
              return (
                <li
                  key={id}
                  className="flex flex-col gap-3 border border-line bg-s-low p-3"
                >
                  <label className="flex flex-col gap-2">
                    <span className="micro">Nome</span>
                    <input
                      value={rascunho}
                      onChange={(e) => {
                        setRascunho(e.target.value)
                        setRecusa(null)
                      }}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        void guardarNome(id)
                      }}
                      autoFocus
                      className="campo"
                    />
                  </label>

                  {recusa && (
                    <p
                      role="status"
                      className="border border-line bg-s-high p-2.5 text-[13px] leading-relaxed text-ink"
                    >
                      {recusa}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={fecharRenomear}
                      className="btn-secundario flex-1 py-2.5"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => void guardarNome(id)}
                      className="btn-primario flex-1 py-2.5"
                    >
                      Guardar
                    </button>
                  </div>
                </li>
              )
            }

            return (
              <li
                key={id}
                className="flex items-start justify-between gap-3 border border-line-2 bg-white p-3"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate text-[14px] leading-5 font-semibold tracking-[0.06em] text-ink uppercase">
                    {categoria.nome}
                  </p>
                  <p className="micro">
                    Parecida com {base} ·{' '}
                    {nPecas === 0
                      ? 'sem peças'
                      : `${nPecas} ${nPecas === 1 ? 'peça' : 'peças'}`}
                  </p>
                </div>

                <div className="flex shrink-0 gap-3">
                  <button
                    type="button"
                    onClick={() => abrirRenomear(categoria)}
                    className="btn-discreto"
                  >
                    Renomear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      fecharRenomear()
                      setAApagar(id)
                    }}
                    className="btn-discreto"
                  >
                    Apagar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
