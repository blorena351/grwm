import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/EmptyState'
import { Simbolo } from '../../components/Simbolo'
import { viagensRepo } from '../../db/repo'
import { pecasDoOutfit, suggestTrip } from '../../engine/suggest'
import { MAX_FORECAST_DAYS, getForecast } from '../../services/weather'
import type { DailyWeather, ItemMala, Outfit, Peca, Viagem } from '../../types'
import { CartaoPrevisao } from './CartaoPrevisao'
import { LooksPlaneados } from './LooksPlaneados'
import { MalaChecklist, type ItemChecklist } from './MalaChecklist'
import { PickerMala } from './PickerMala'
import { chaveMala, sincronizarMala } from './mala'
import { diasDePrevisaoAte, formatarIntervalo, numeroDeDias } from './datas'

interface Props {
  viagem: Viagem
  outfits: Outfit[]
  pecas: Peca[]
  onVoltar: () => void
  onApagar: (id: number) => void
}

export function ViagemDetalhe({
  viagem,
  outfits,
  pecas,
  onVoltar,
  onApagar,
}: Props) {
  const [previsao, setPrevisao] = useState<DailyWeather[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const [aConfirmarApagar, setAConfirmarApagar] = useState(false)
  const [aAdicionar, setAAdicionar] = useState(false)

  const { lat, lon } = viagem.destino
  const { dataInicio, dataFim, id: viagemId } = viagem

  useEffect(() => {
    let vivo = true
    setPrevisao(null)
    setErro(null)

    getForecast(lat, lon, diasDePrevisaoAte(dataFim))
      .then((dias) => {
        if (vivo) setPrevisao(dias)
      })
      .catch(() => {
        if (vivo) {
          setErro('Não foi possível obter a previsão para este destino.')
        }
      })

    return () => {
      vivo = false
    }
  }, [lat, lon, dataFim, tentativa])

  // --- plano -----------------------------------------------------------------

  const diasDaViagem = useMemo(
    () =>
      (previsao ?? []).filter((d) => d.date >= dataInicio && d.date <= dataFim),
    [previsao, dataInicio, dataFim],
  )

  const plano = useMemo(
    () =>
      previsao === null
        ? null
        : suggestTrip(diasDaViagem, outfits, pecas, [], { dataInicio, dataFim }),
    [previsao, diasDaViagem, outfits, pecas, dataInicio, dataFim],
  )

  /** Ids das peças propostas pelo motor para esta viagem. */
  const doPlano = useMemo(
    () =>
      (plano?.mala ?? [])
        .map((p) => p.id)
        .filter((id): id is number => id !== undefined),
    [plano],
  )

  // A checklist guardada manda no `feito`; a sugestão só acrescenta.
  const mala = useMemo(
    () => (plano === null ? [] : sincronizarMala(doPlano, viagem.mala)),
    [plano, doPlano, viagem.mala],
  )

  const chaveNova = chaveMala(mala)
  const chaveGuardada = chaveMala(viagem.mala)

  // Persistir só quando a sugestão traz peças novas (ou é a primeira abertura).
  useEffect(() => {
    if (viagemId === undefined || plano === null) return
    if (chaveNova === chaveGuardada) return
    void viagensRepo.updateMala(viagemId, mala)
  }, [viagemId, plano, mala, chaveNova, chaveGuardada])

  /** Nº de dias do plano em que cada peça é usada — detalhe "em N looks". */
  const usosPorPeca = useMemo(() => {
    const usos = new Map<number, number>()
    for (const dia of plano?.porDia ?? []) {
      if (!dia.outfit) continue
      for (const peca of pecasDoOutfit(dia.outfit, pecas)) {
        if (peca.id === undefined) continue
        usos.set(peca.id, (usos.get(peca.id) ?? 0) + 1)
      }
    }
    return usos
  }, [plano, pecas])

  const pecasPorOutfit = useMemo(() => {
    const contagem = new Map<number, number>()
    for (const outfit of plano?.outfitsUsados ?? []) {
      if (outfit.id === undefined) continue
      contagem.set(outfit.id, pecasDoOutfit(outfit, pecas).length)
    }
    return contagem
  }, [plano, pecas])

  const itens: ItemChecklist[] = useMemo(() => {
    const porId = new Map(pecas.map((p) => [p.id, p]))
    // Peças apagadas do catálogo ficam guardadas mas não se mostram.
    return mala.flatMap((item) => {
      const peca = porId.get(item.pecaId)
      if (!peca) return []
      return [{ peca, feito: item.feito, usos: usosPorPeca.get(item.pecaId) ?? 0 }]
    })
  }, [mala, pecas, usosPorPeca])

  function guardarMala(nova: ItemMala[]) {
    if (viagemId === undefined) return
    void viagensRepo.updateMala(viagemId, nova)
  }

  const alternar = (pecaId: number) =>
    guardarMala(
      mala.map((item) =>
        item.pecaId === pecaId ? { ...item, feito: !item.feito } : item,
      ),
    )

  const juntar = (pecaId: number) =>
    guardarMala([...mala, { pecaId, feito: false }])

  const tirar = (pecaId: number) =>
    guardarMala(mala.filter((item) => item.pecaId !== pecaId))

  // --- cabeçalho -------------------------------------------------------------

  const dias = numeroDeDias(dataInicio, dataFim)

  const cabecalho = (
    <header className="flex flex-col gap-4 border-b border-line-2 pb-5">
      <button
        type="button"
        onClick={onVoltar}
        className="micro flex items-center gap-1.5 self-start text-ink"
      >
        <Simbolo nome="arrow_back" className="text-[18px]" />
        Viagens
      </button>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="titulo-pagina truncate">{viagem.destino.nome}</h1>
          <p className="micro mt-2">
            {viagem.destino.pais && `${viagem.destino.pais} · `}
            {formatarIntervalo(dataInicio, dataFim)} · {dias}{' '}
            {dias === 1 ? 'dia' : 'dias'}
          </p>
        </div>

        {!aConfirmarApagar && (
          <button
            type="button"
            onClick={() => setAConfirmarApagar(true)}
            aria-label="Apagar viagem"
            className="shrink-0 border border-line-2 p-2.5 text-ink transition-colors hover:border-line hover:bg-ink hover:text-bg"
          >
            <Simbolo nome="delete" className="text-[20px]" />
          </button>
        )}
      </div>

      {/* Confirmação no próprio ecrã — `window.confirm` é bloqueado em
          alguns webviews e a viagem nunca chegava a ser apagada. */}
      {aConfirmarApagar && (
        <div className="flex flex-col gap-3 bg-ink p-4 text-bg">
          <p className="text-[14px] leading-5 font-semibold tracking-[0.1em] uppercase">
            Apagar a viagem a {viagem.destino.nome}?
          </p>
          <p className="text-[13px] leading-relaxed text-bg/70">
            A mala e o plano desaparecem. Os outfits e as peças ficam no
            catálogo. Esta acção não pode ser desfeita.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAConfirmarApagar(false)}
              className="flex-1 border border-bg px-4 py-2.5 text-[14px] leading-5 font-semibold tracking-[0.1em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink"
            >
              Manter
            </button>
            <button
              type="button"
              onClick={() => viagemId !== undefined && onApagar(viagemId)}
              className="flex-1 border border-bg bg-bg px-4 py-2.5 text-[14px] leading-5 font-semibold tracking-[0.1em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg"
            >
              Apagar
            </button>
          </div>
        </div>
      )}
    </header>
  )

  // --- estados sem plano possível --------------------------------------------

  if (outfits.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        {cabecalho}
        <EmptyState
          simbolo="style"
          icone="Outfits"
          mensagem="Sem outfits no catálogo"
          detalhe="O plano da viagem monta-se a partir dos teus outfits. Cria pelo menos um."
          acao={
            <Link to="/outfits" className="btn-primario inline-block py-2.5">
              Ir para Outfits
            </Link>
          }
        />
      </div>
    )
  }

  if (erro) {
    return (
      <div className="flex flex-col gap-5">
        {cabecalho}
        <EmptyState
          simbolo="cloud_off"
          icone="Previsão"
          mensagem={erro}
          detalhe="Verifica a ligação à internet e tenta outra vez."
          acao={
            <button
              type="button"
              onClick={() => setTentativa((n) => n + 1)}
              className="btn-primario py-2.5"
            >
              Tentar novamente
            </button>
          }
        />
      </div>
    )
  }

  if (previsao === null || plano === null) {
    return (
      <div className="flex flex-col gap-5">
        {cabecalho}
        <p className="micro py-10 text-center">A obter previsão…</p>
      </div>
    )
  }

  if (aAdicionar) {
    return (
      <PickerMala
        pecas={pecas}
        naMala={mala.map((item) => item.pecaId)}
        doPlano={doPlano}
        onJuntar={juntar}
        onTirar={tirar}
        onFechar={() => setAAdicionar(false)}
      />
    )
  }

  const semPrevisao = plano.diasSemPrevisao

  return (
    <div className="flex flex-col gap-6">
      {cabecalho}

      {diasDaViagem.length > 0 ? (
        <CartaoPrevisao
          destino={viagem.destino.nome}
          intervalo={formatarIntervalo(dataInicio, dataFim)}
          dias={diasDaViagem}
        />
      ) : (
        <EmptyState
          simbolo="calendar_today"
          icone="Previsão"
          mensagem="Ainda sem previsão para estes dias"
          detalhe={`A previsão só cobre os próximos ${MAX_FORECAST_DAYS} dias. Volta mais perto da data da viagem.`}
        />
      )}

      {semPrevisao.length > 0 && diasDaViagem.length > 0 && (
        <div className="flex items-start gap-3 border border-line-2 bg-s p-4">
          <Simbolo
            nome="event_busy"
            className="shrink-0 text-[20px] text-ink-2"
          />
          <div>
            <p className="micro text-ink">
              {semPrevisao.length} {semPrevisao.length === 1 ? 'dia' : 'dias'} sem
              previsão
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
              {formatarIntervalo(
                semPrevisao[0],
                semPrevisao[semPrevisao.length - 1],
              )}{' '}
              fica fora dos {MAX_FORECAST_DAYS} dias que a previsão cobre. O
              plano e a mala só contam com os dias já previstos.
            </p>
          </div>
        </div>
      )}

      {itens.length > 0 ? (
        <MalaChecklist
          itens={itens}
          onAlternar={alternar}
          onAdicionar={() => setAAdicionar(true)}
        />
      ) : (
        <section className="flex flex-col gap-3 border-t border-line-2 pt-6">
          <h2 className="micro">Mala</h2>
          <EmptyState
            simbolo="luggage"
            mensagem="Mala vazia"
            detalhe="Sem previsão não há sugestão — mas podes juntar peças à mão."
            acao={
              <button
                type="button"
                onClick={() => setAAdicionar(true)}
                className="btn-primario py-2.5"
              >
                Adicionar item
              </button>
            }
          />
        </section>
      )}

      {plano.porDia.length > 0 && (
        <LooksPlaneados
          dias={plano.porDia}
          dataInicio={dataInicio}
          pecasPorOutfit={pecasPorOutfit}
        />
      )}
    </div>
  )
}
