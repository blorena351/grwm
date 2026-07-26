import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { EmptyState } from '../../components/EmptyState'
import { Simbolo } from '../../components/Simbolo'
import { checkinsRepo, outfitsRepo, pecasRepo } from '../../db/repo'
import { outfitWarmth, pecasDoOutfit, suggestDaily } from '../../engine/suggest'
import type { Outfit } from '../../types'
import { LocalPicker } from './LocalPicker'
import { porqueEsteOutfit } from './motivo'
import { OutfitDestaque } from './OutfitDestaque'
import { TempoHero } from './TempoHero'
import { useTempoHoje } from './useTempoHoje'

const BOTAO_PRIMARIO = 'btn-primario w-full'
const BOTAO_SECUNDARIO = 'btn-secundario w-full'
const BOTAO_ACAO = 'btn-primario inline-flex'
const BOTAO_DISCRETO = 'btn-discreto self-center'
const BOTAO_TEXTO = 'btn-discreto'
const TITULO_SECAO = 'micro'

function Carregando({ texto }: { texto: string }) {
  return (
    <p className="micro animate-pulse border border-line-2 bg-s-low px-4 py-6">
      {texto}
    </p>
  )
}

interface Props {
  hoje: string
  /** Remonta esta secção para o browser voltar a pedir a localização. */
  onTentarLocalizacao: () => void
}

export function CheckinDiario({ hoje, onTentarLocalizacao }: Props) {
  const tempo = useTempoHoje(hoje)
  const outfits = useLiveQuery(() => outfitsRepo.getAll(), [])
  const pecas = useLiveQuery(() => pecasRepo.getAll(), [])
  const checkin = useLiveQuery(() => checkinsRepo.getByDate(hoje), [hoje])
  const historico = useLiveQuery(() => checkinsRepo.getAll(), [])

  const [indice, setIndice] = useState(0)
  const [aTrocar, setATrocar] = useState(false)
  const [aGravar, setAGravar] = useState(false)
  const [aDefinirLocal, setADefinirLocal] = useState(false)

  // Sem rede, o snapshot guardado no check-in ainda serve para mostrar o dia.
  const weather = tempo.weather ?? checkin?.weather ?? null

  // Nota sob a previsão: nunca mostrar meteorologia antiga sem o dizer.
  const notaTempo =
    tempo.weather === null && weather
      ? 'Sem previsão nova — a mostrar a que ficou guardada no check-in.'
      : tempo.erro

  const ranking = useMemo(() => {
    if (!weather || !outfits || !pecas) return []
    // O check-in de hoje fica fora da recência: senão, cada "Outra sugestão"
    // penalizava as propostas que ele próprio acabou de registar.
    const anteriores = (historico ?? []).filter((c) => c.date !== hoje)
    return suggestDaily(outfits, pecas, weather, anteriores)
  }, [weather, outfits, pecas, historico, hoje])

  const aceite =
    checkin?.outfitId != null
      ? outfits?.find((o) => o.id === checkin.outfitId)
      : undefined

  // A trocar de outfit, o que já está vestido sai das alternativas.
  const propostas =
    aTrocar && aceite
      ? ranking.filter((s) => s.outfit.id !== aceite.id)
      : ranking

  const pos = Math.min(indice, Math.max(propostas.length - 1, 0))
  const proposta = propostas[pos]
  const temMais = pos < propostas.length - 1

  const sugeridos = useMemo(() => {
    const propostos = propostas
      .slice(0, pos + 1)
      .map((s) => s.outfit.id)
      .filter((id): id is number => id !== undefined)
    return [...new Set([...(checkin?.sugeridos ?? []), ...propostos])]
  }, [propostas, pos, checkin])

  async function vestir(outfit: Outfit) {
    if (!weather || outfit.id === undefined) return
    setAGravar(true)
    try {
      await checkinsRepo.upsert({
        date: hoje,
        outfitId: outfit.id,
        sugeridos,
        weather,
      })
      setATrocar(false)
      setIndice(0)
    } finally {
      setAGravar(false)
    }
  }

  function abrirSugestoes() {
    setIndice(0)
    setATrocar(true)
  }

  const catalogoPronto = outfits !== undefined && pecas !== undefined
  const mostrarAceite = aceite !== undefined && !aTrocar
  const pecasAceite =
    aceite && pecas ? pecasDoOutfit(aceite, pecas) : []

  return (
    <div className="flex flex-col gap-7">
      {/* ── Tempo ──────────────────────────────────────────────── */}
      {aDefinirLocal ? (
        <LocalPicker
          onEscolher={(local) => {
            tempo.definirLocalManual(local)
            setADefinirLocal(false)
          }}
          onCancelar={() => setADefinirLocal(false)}
        />
      ) : weather ? (
        <TempoHero
          weather={weather}
          localManual={tempo.localManual}
          nota={notaTempo}
          onMudarLocal={() => setADefinirLocal(true)}
          onUsarAutomatica={tempo.usarLocalizacaoAutomatica}
        />
      ) : tempo.estado === 'localizacao' ? (
        <Carregando texto="A obter a tua localização…" />
      ) : tempo.estado === 'loading' ? (
        <Carregando texto="A obter a meteorologia…" />
      ) : tempo.estado === 'sem-localizacao' ? (
        <EmptyState
          simbolo="location_off"
          icone="Localização"
          mensagem="Sem acesso à localização"
          // A mensagem vem do hook: distingue permissão negada de contexto
          // não seguro (fora de HTTPS/localhost a API nem existe).
          detalhe={`Sem localização não há previsão — e sem previsão não há sugestão. ${
            tempo.erro ?? 'Autoriza o acesso nas permissões do browser.'
          }`}
          acao={
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={onTentarLocalizacao}
                className={BOTAO_ACAO}
              >
                <Simbolo nome="refresh" className="text-[18px]" />
                Tentar de novo
              </button>
              <button
                type="button"
                onClick={() => setADefinirLocal(true)}
                className={BOTAO_TEXTO}
              >
                Definir localização manualmente
              </button>
            </div>
          }
        />
      ) : (
        <EmptyState
          simbolo="cloud_off"
          icone="Meteorologia"
          mensagem="Sem meteorologia para hoje"
          detalhe={tempo.erro ?? 'Verifica a ligação e tenta de novo.'}
          acao={
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={tempo.recarregar}
                className={BOTAO_ACAO}
              >
                <Simbolo nome="refresh" className="text-[18px]" />
                Tentar de novo
              </button>
              <button
                type="button"
                onClick={() => setADefinirLocal(true)}
                className={BOTAO_TEXTO}
              >
                Definir localização manualmente
              </button>
            </div>
          }
        />
      )}

      {/* ── Outfit do dia ──────────────────────────────────────── */}
      {!catalogoPronto ? null : outfits.length === 0 ? (
        <EmptyState
          simbolo="style"
          icone="Catálogo"
          mensagem="Ainda não há outfits no catálogo"
          detalhe="Cria o primeiro outfit para receberes uma proposta todas as manhãs."
          acao={
            <Link to="/outfits" className={BOTAO_ACAO}>
              Ir para Outfits
            </Link>
          }
        />
      ) : mostrarAceite ? (
        <section className="flex flex-col gap-3">
          <h2 className={TITULO_SECAO}>Hoje vestes</h2>
          <OutfitDestaque
            outfit={aceite}
            pecas={pecasAceite}
            badge="Escolhido"
            porque={
              weather
                ? porqueEsteOutfit(
                    outfitWarmth(pecasAceite),
                    weather,
                    pecasAceite,
                  )
                : undefined
            }
            acoes={
              <button
                type="button"
                onClick={abrirSugestoes}
                className={BOTAO_SECUNDARIO}
              >
                <Simbolo nome="shuffle" className="text-[18px]" />
                Trocar de outfit
              </button>
            }
          />
        </section>
      ) : !weather ? null : proposta ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className={TITULO_SECAO}>
              {aTrocar ? 'Escolhe outro' : 'Proposta para hoje'}
            </h2>
            {propostas.length > 1 && (
              <span className="micro">
                {pos + 1} / {propostas.length}
              </span>
            )}
          </div>

          <OutfitDestaque
            outfit={proposta.outfit}
            pecas={pecasDoOutfit(proposta.outfit, pecas)}
            badge="Proposta"
            porque={porqueEsteOutfit(
              proposta.warmth,
              weather,
              pecasDoOutfit(proposta.outfit, pecas),
            )}
            acoes={
              <>
                <button
                  type="button"
                  onClick={() => vestir(proposta.outfit)}
                  disabled={aGravar}
                  className={BOTAO_PRIMARIO}
                >
                  <Simbolo nome="check_circle" className="text-[18px]" />
                  Vestir este
                </button>
                <button
                  type="button"
                  onClick={() => setIndice(pos + 1)}
                  disabled={!temMais}
                  className={BOTAO_SECUNDARIO}
                >
                  <Simbolo nome="shuffle" className="text-[18px]" />
                  {temMais ? 'Outra sugestão' : 'Sem mais opções'}
                </button>
              </>
            }
          />

          {aTrocar && (
            <button
              type="button"
              onClick={() => {
                setATrocar(false)
                setIndice(0)
              }}
              className={BOTAO_DISCRETO}
            >
              Manter o que já escolhi
            </button>
          )}
        </section>
      ) : (
        <EmptyState
          simbolo="style"
          icone="Catálogo"
          mensagem="Não há outra alternativa no catálogo"
          detalhe="Só tens este outfit disponível. Cria mais para teres por onde escolher."
          acao={
            <div className="flex flex-col items-center gap-3">
              <Link to="/outfits" className={BOTAO_ACAO}>
                Ir para Outfits
              </Link>
              {aTrocar && (
                <button
                  type="button"
                  onClick={() => setATrocar(false)}
                  className={BOTAO_DISCRETO}
                >
                  Manter o que já escolhi
                </button>
              )}
            </div>
          }
        />
      )}
    </div>
  )
}
