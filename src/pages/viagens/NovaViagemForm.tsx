import { useEffect, useState } from 'react'
import { Simbolo } from '../../components/Simbolo'
import { viagensRepo } from '../../db/repo'
import { hojeISO } from '../../lib/datas'
import { searchPlaces } from '../../services/geocode'
import type { Destino } from '../../types'

const ATRASO_PESQUISA = 350
const MIN_CARACTERES = 2

/**
 * Campo de data: o ícone nativo do browser é esticado por cima do campo todo
 * e posto a zero de opacidade — fica só o `calendar_today` do design system,
 * e tocar em qualquer ponto do campo continua a abrir o picker nativo.
 */
const CAMPO_DATA =
  'relative w-full cursor-pointer bg-transparent py-2.5 text-ink focus:outline-none ' +
  '[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 ' +
  '[&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full ' +
  '[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0'

interface Props {
  onCancelar: () => void
  onCriada: (id: number) => void
}

export function NovaViagemForm({ onCancelar, onCriada }: Props) {
  const [query, setQuery] = useState('')
  const [destino, setDestino] = useState<Destino | null>(null)
  const [resultados, setResultados] = useState<Destino[] | null>(null)
  const [aPesquisar, setAPesquisar] = useState(false)
  const [erroPesquisa, setErroPesquisa] = useState<string | null>(null)

  const [dataInicio, setDataInicio] = useState(hojeISO)
  const [dataFim, setDataFim] = useState(hojeISO)
  const [aGuardar, setAGuardar] = useState(false)
  const [erroGuardar, setErroGuardar] = useState<string | null>(null)

  // Pesquisa com atraso, para não disparar um pedido por cada tecla.
  useEffect(() => {
    const nome = query.trim()
    if (destino || nome.length < MIN_CARACTERES) {
      setResultados(null)
      setErroPesquisa(null)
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
          setErroPesquisa(null)
        })
        .catch(() => {
          if (!vivo) return
          setResultados(null)
          setErroPesquisa('Não foi possível pesquisar destinos. Verifica a ligação.')
        })
        .finally(() => {
          if (vivo) setAPesquisar(false)
        })
    }, ATRASO_PESQUISA)

    return () => {
      vivo = false
      clearTimeout(temporizador)
    }
  }, [query, destino])

  const datasInvalidas = dataFim < dataInicio
  const podeGuardar = destino !== null && !datasInvalidas && !aGuardar

  function escolherDestino(escolhido: Destino) {
    setDestino(escolhido)
    setQuery([escolhido.nome, escolhido.pais].filter(Boolean).join(', '))
    setResultados(null)
  }

  function limparDestino() {
    setDestino(null)
    setQuery('')
  }

  async function guardar(evento: React.FormEvent) {
    evento.preventDefault()
    if (!destino || datasInvalidas) return

    setAGuardar(true)
    setErroGuardar(null)
    try {
      const id = await viagensRepo.add({
        destino,
        dataInicio,
        dataFim,
        createdAt: new Date(),
      })
      onCriada(id)
    } catch {
      setErroGuardar('Não foi possível guardar a viagem.')
      setAGuardar(false)
    }
  }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">Nova viagem</h1>
        <button type="button" onClick={onCancelar} className="btn-discreto">
          Cancelar
        </button>
      </header>

      {/* --- destino --- */}
      <div className="flex flex-col gap-2">
        <label htmlFor="destino" className="micro">
          Destino
        </label>

        <div className="flex items-center gap-2 border-b border-line-2 transition-colors focus-within:border-line">
          <Simbolo
            nome="location_on"
            className="shrink-0 text-[20px] text-ink-2"
          />
          <input
            id="destino"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (destino) setDestino(null)
            }}
            placeholder="Ex. Lisboa"
            // O "×" nativo do `type=search` é azul e quebra o monocromático:
            // limpar o destino é o que o botão "Alterar" faz.
            className="w-full bg-transparent py-2.5 text-ink focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {destino && (
            <button
              type="button"
              onClick={limparDestino}
              className="micro shrink-0 px-2 py-1 hover:text-ink"
            >
              Alterar
            </button>
          )}
        </div>

        {destino ? (
          <p className="micro flex items-center gap-1.5 self-start border border-line px-2 py-1 text-ink">
            <Simbolo nome="check" className="text-[14px]" />
            {destino.nome}
            {destino.pais && `, ${destino.pais}`}
          </p>
        ) : (
          <>
            {aPesquisar && <p className="micro">A pesquisar…</p>}

            {erroPesquisa && (
              <p className="text-[13px] text-ink" role="alert">
                {erroPesquisa}
              </p>
            )}

            {resultados !== null && resultados.length === 0 && !aPesquisar && (
              <p className="text-[13px] text-ink-2">
                Sem resultados para “{query.trim()}”. Tenta outro nome.
              </p>
            )}

            {resultados !== null && resultados.length > 0 && (
              <ul className="divide-y divide-line-2 border border-line-2 bg-s-low">
                {resultados.map((r) => (
                  <li key={`${r.nome}-${r.lat}-${r.lon}`}>
                    <button
                      type="button"
                      onClick={() => escolherDestino(r)}
                      className="flex w-full flex-col items-start gap-1 px-3 py-3 text-left transition-colors hover:bg-ink hover:text-bg"
                    >
                      <span className="text-[14px] leading-5 font-semibold tracking-[0.06em] uppercase">
                        {r.nome}
                      </span>
                      {r.pais && (
                        <span className="text-[12px] leading-4 font-medium tracking-[0.05em] uppercase">
                          {r.pais}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {/* --- datas --- */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="dataInicio" className="micro">
            Início
          </label>
          <div className="relative flex items-center border-b border-line-2 transition-colors focus-within:border-line">
            <Simbolo
              nome="calendar_today"
              className="pointer-events-none absolute left-0 text-[18px] text-ink-2"
            />
            <input
              id="dataInicio"
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className={`${CAMPO_DATA} pl-7`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="dataFim" className="micro">
            Fim
          </label>
          <div
            className={`relative flex items-center border-b transition-colors focus-within:border-line ${
              datasInvalidas ? 'border-line' : 'border-line-2'
            }`}
          >
            <Simbolo
              nome="calendar_today"
              className="pointer-events-none absolute left-0 text-[18px] text-ink-2"
            />
            <input
              id="dataFim"
              type="date"
              value={dataFim}
              min={dataInicio}
              onChange={(e) => setDataFim(e.target.value)}
              className={`${CAMPO_DATA} pl-7`}
            />
          </div>
        </div>
      </div>

      {datasInvalidas && (
        <p className="text-[13px] text-ink" role="alert">
          A data de fim tem de ser igual ou posterior à de início.
        </p>
      )}

      {erroGuardar && (
        <p className="text-[13px] text-ink" role="alert">
          {erroGuardar}
        </p>
      )}

      <button
        type="submit"
        disabled={!podeGuardar}
        className="btn-primario"
      >
        {aGuardar ? 'A guardar…' : 'Criar viagem'}
      </button>
    </form>
  )
}
