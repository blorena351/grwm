import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/EmptyState'
import { Simbolo } from '../../components/Simbolo'
import { outfitsRepo, pecasRepo, viagensRepo } from '../../db/repo'
import { hojeISO } from '../../lib/datas'
import { NovaViagemForm } from './NovaViagemForm'
import { ViagemDetalhe } from './ViagemDetalhe'
import { formatarIntervalo, numeroDeDias } from './datas'

/** Vista activa da página: lista, formulário de criação ou detalhe. */
type Vista = { tipo: 'lista' } | { tipo: 'nova' } | { tipo: 'detalhe'; id: number }

export function ViagensPage() {
  const [vista, setVista] = useState<Vista>({ tipo: 'lista' })

  const viagens = useLiveQuery(() => viagensRepo.getAll(), [])
  const outfits = useLiveQuery(() => outfitsRepo.getAll(), [])
  const pecas = useLiveQuery(() => pecasRepo.getAll(), [])

  const voltar = () => setVista({ tipo: 'lista' })

  async function apagar(id: number) {
    await viagensRepo.delete(id)
    voltar()
  }

  if (vista.tipo === 'nova') {
    return (
      <NovaViagemForm
        onCancelar={voltar}
        onCriada={(id) => setVista({ tipo: 'detalhe', id })}
      />
    )
  }

  // Enquanto as queries não resolvem, evita piscar estados vazios.
  if (!viagens || !outfits || !pecas) {
    return <p className="micro py-10 text-center">A carregar…</p>
  }

  if (vista.tipo === 'detalhe') {
    const viagem = viagens.find((v) => v.id === vista.id)
    if (viagem) {
      return (
        <ViagemDetalhe
          viagem={viagem}
          outfits={outfits}
          pecas={pecas}
          onVoltar={voltar}
          onApagar={apagar}
        />
      )
    }
  }

  const hoje = hojeISO()

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">Viagens</h1>
        <button
          type="button"
          onClick={() => setVista({ tipo: 'nova' })}
          className="btn-primario shrink-0 py-2.5"
        >
          Nova viagem
        </button>
      </header>

      {outfits.length === 0 && (
        <EmptyState
          simbolo="style"
          icone="Outfits"
          mensagem="Sem outfits no catálogo"
          detalhe="A mala monta-se a partir dos teus outfits — cria pelo menos um antes de planear."
          acao={
            <Link to="/outfits" className="btn-primario inline-block py-2.5">
              Ir para Outfits
            </Link>
          }
        />
      )}

      {viagens.length === 0 ? (
        <EmptyState
          simbolo="travel_explore"
          icone="Mala"
          mensagem="Sem viagens planeadas"
          detalhe="Cria uma viagem com destino e datas para receber a lista de mala."
          acao={
            <button
              type="button"
              onClick={() => setVista({ tipo: 'nova' })}
              className="btn-primario py-2.5"
            >
              Nova viagem
            </button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {viagens.map((viagem) => {
            const dias = numeroDeDias(viagem.dataInicio, viagem.dataFim)
            const passada = viagem.dataFim < hoje

            return (
              <li key={viagem.id}>
                <button
                  type="button"
                  onClick={() =>
                    viagem.id !== undefined &&
                    setVista({ tipo: 'detalhe', id: viagem.id })
                  }
                  className={`group flex w-full items-center gap-3 border border-line-2 bg-bg p-4 text-left transition-colors hover:border-line hover:bg-ink hover:text-bg ${
                    passada ? 'opacity-60' : ''
                  }`}
                >
                  <Simbolo
                    nome="location_on"
                    className="shrink-0 text-[22px] text-ink-2 group-hover:text-bg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] leading-6 font-semibold tracking-[0.06em] uppercase">
                      {viagem.destino.nome}
                    </p>
                    <p className="mt-1 truncate text-[12px] leading-4 font-medium tracking-[0.05em] text-ink-2 uppercase group-hover:text-bg">
                      {viagem.destino.pais && `${viagem.destino.pais} · `}
                      {formatarIntervalo(viagem.dataInicio, viagem.dataFim)}
                      {' · '}
                      {dias} {dias === 1 ? 'dia' : 'dias'}
                      {passada && ' · terminada'}
                    </p>
                  </div>
                  <Simbolo
                    nome="arrow_forward"
                    className="shrink-0 text-[20px] text-ink-3 group-hover:text-bg"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
