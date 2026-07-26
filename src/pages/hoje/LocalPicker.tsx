import { useEffect, useState } from 'react'
import { Simbolo } from '../../components/Simbolo'
import { searchPlaces } from '../../services/geocode'
import type { LocalManual } from '../../services/location'
import type { Destino } from '../../types'

const ATRASO_PESQUISA = 350
const MIN_CARACTERES = 2

interface Props {
  onEscolher: (local: LocalManual) => void
  onCancelar: () => void
}

/** Pesquisa de cidade para definir a localização à mão (plano B da geolocalização). */
export function LocalPicker({ onEscolher, onCancelar }: Props) {
  const [query, setQuery] = useState('')
  const [resultados, setResultados] = useState<Destino[] | null>(null)
  const [aPesquisar, setAPesquisar] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Pesquisa com atraso, para não disparar um pedido por cada tecla.
  useEffect(() => {
    const nome = query.trim()
    if (nome.length < MIN_CARACTERES) {
      setResultados(null)
      setErro(null)
      setAPesquisar(false)
      return
    }

    let vivo = true
    setAPesquisar(true)
    const temporizador = setTimeout(() => {
      searchPlaces(nome)
        .then((r) => {
          if (!vivo) return
          setResultados(r)
          setErro(null)
        })
        .catch(() => {
          if (!vivo) return
          setResultados(null)
          setErro('Não foi possível pesquisar cidades. Verifica a ligação.')
        })
        .finally(() => {
          if (vivo) setAPesquisar(false)
        })
    }, ATRASO_PESQUISA)

    return () => {
      vivo = false
      clearTimeout(temporizador)
    }
  }, [query])

  return (
    <div className="flex flex-col gap-3 border border-line-2 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="cidade" className="micro">
          Cidade
        </label>
        <button type="button" onClick={onCancelar} className="btn-discreto">
          Cancelar
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-line-2 focus-within:border-line">
        <Simbolo nome="search" className="shrink-0 text-[20px] text-ink-3" />
        <input
          id="cidade"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex. Lisboa"
          // Sem `campo`: a border-bottom do v2 vive na linha que junta o
          // ícone ao input (`focus-within`), para o ícone ficar por dentro.
          className="w-full bg-transparent py-2.5 text-ink focus:outline-none"
        />
      </div>

      {aPesquisar && <p className="micro">A pesquisar…</p>}

      {erro && (
        <p className="text-[13px] text-ink" role="alert">
          {erro}
        </p>
      )}

      {resultados !== null && resultados.length === 0 && !aPesquisar && (
        <p className="text-[13px] text-ink-2">
          Sem resultados para “{query.trim()}”. Tenta outro nome.
        </p>
      )}

      {resultados !== null && resultados.length > 0 && (
        <ul className="divide-y divide-line-2 border border-line-2 bg-bg">
          {resultados.map((r) => (
            <li key={`${r.nome}-${r.lat}-${r.lon}`}>
              <button
                type="button"
                onClick={() =>
                  onEscolher({ nome: r.nome, lat: r.lat, lon: r.lon })
                }
                className="group flex w-full flex-col items-start gap-1 px-3 py-3 text-left text-ink transition-colors hover:bg-ink hover:text-bg active:bg-ink active:text-bg"
              >
                <span className="text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase">
                  {r.nome}
                </span>
                {r.pais && (
                  <span className="micro group-hover:text-bg group-active:text-bg">
                    {r.pais}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
