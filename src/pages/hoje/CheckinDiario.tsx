import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { EmptyState } from '../../components/EmptyState'
import {
  EtiquetaOcasiao,
  SeletorOcasiao,
} from '../../components/SeletorOcasiao'
import { Simbolo } from '../../components/Simbolo'
import { checkinsRepo, outfitsRepo, pecasRepo } from '../../db/repo'
import { pecasDoOutfit, suggestDaily } from '../../engine/suggest'
import { outfitsParaOcasiao } from '../../lib/ocasioes'
import { OCASIAO_LABELS, type Ocasiao, type Outfit } from '../../types'
import { JaVestisteHoje } from './JaVestisteHoje'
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

/**
 * Check-in do dia (v3): a página **não propõe nada até saber para que é**.
 * Meteorologia → o que já foi vestido hoje → seletor de ocasião → proposta
 * filtrada por essa ocasião. Vestir grava um check-in novo e devolve o
 * utilizador ao seletor, porque quem se veste de manhã para o desporto
 * volta a vestir-se ao almoço.
 */
export function CheckinDiario({ hoje, onTentarLocalizacao }: Props) {
  const tempo = useTempoHoje(hoje)
  const outfits = useLiveQuery(() => outfitsRepo.getAll(), [])
  const pecas = useLiveQuery(() => pecasRepo.getAll(), [])
  // Vários check-ins por dia (v3): a lista de hoje, por ordem cronológica.
  const checkinsHoje = useLiveQuery(() => checkinsRepo.getByDate(hoje), [hoje])
  const historico = useLiveQuery(() => checkinsRepo.getAll(), [])

  /** `null` = ainda não sabemos para que é; é o seletor que está no ecrã. */
  const [ocasiao, setOcasiao] = useState<Ocasiao | null>(null)
  const [indice, setIndice] = useState(0)
  const [aGravar, setAGravar] = useState(false)
  const [aDefinirLocal, setADefinirLocal] = useState(false)

  const registos = checkinsHoje ?? []

  // Sem rede, o snapshot guardado no último check-in ainda serve para mostrar
  // o dia.
  const weather = tempo.weather ?? registos.at(-1)?.weather ?? null

  // Nota sob a previsão: nunca mostrar meteorologia antiga sem o dizer.
  const notaTempo =
    tempo.weather === null && weather
      ? 'Sem previsão nova — a mostrar a que ficou guardada no check-in.'
      : tempo.erro

  // A ocasião nunca entra no motor: filtra o catálogo *antes* da chamada
  // (ver ARCHITECTURE.md → v3). Outfits sem ocasiões marcadas servem para
  // todas — é o que `outfitsParaOcasiao` garante.
  const elegiveis = useMemo(
    () => (ocasiao && outfits ? outfitsParaOcasiao(outfits, ocasiao) : []),
    [outfits, ocasiao],
  )

  // O histórico vai inteiro, incluindo os check-ins de hoje: a janela de
  // recência do motor são as últimas 3 vezes que o utilizador se vestiu, e o
  // que foi vestido de manhã não deve encabeçar a proposta da tarde.
  const ranking = useMemo(() => {
    if (!weather || !pecas || elegiveis.length === 0) return []
    return suggestDaily(elegiveis, pecas, weather, historico ?? [])
  }, [weather, pecas, elegiveis, historico])

  const pos = Math.min(indice, Math.max(ranking.length - 1, 0))
  const proposta = ranking[pos]
  const temMais = pos < ranking.length - 1

  /** Tudo o que foi mostrado até chegar a esta proposta. */
  const sugeridos = useMemo(
    () =>
      ranking
        .slice(0, pos + 1)
        .map((s) => s.outfit.id)
        .filter((id): id is number => id !== undefined),
    [ranking, pos],
  )

  async function vestir(outfit: Outfit) {
    if (!weather || outfit.id === undefined || ocasiao === null) return
    setAGravar(true)
    try {
      await checkinsRepo.adicionar({
        date: hoje,
        outfitId: outfit.id,
        ocasiao,
        sugeridos,
        weather,
      })
      // Vestir não é um estado terminal: volta-se ao seletor para se poder
      // escolher outra ocasião e vestir outra vez no mesmo dia.
      voltarAoSeletor()
    } finally {
      setAGravar(false)
    }
  }

  function escolherOcasiao(escolhida: Ocasiao) {
    setOcasiao(escolhida)
    setIndice(0)
  }

  function voltarAoSeletor() {
    setOcasiao(null)
    setIndice(0)
  }

  const catalogoPronto = outfits !== undefined && pecas !== undefined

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

      {/* ── Já vestiste hoje ───────────────────────────────────── */}
      {outfits !== undefined && registos.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={TITULO_SECAO}>Já vestiste hoje</h2>
          <JaVestisteHoje
            checkins={registos}
            outfits={outfits}
            onRemover={(id) => {
              void checkinsRepo.remover(id)
            }}
          />
        </section>
      )}

      {/* ── Ocasião → proposta ─────────────────────────────────── */}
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
      ) : !weather ? null : ocasiao === null ? (
        <section className="flex flex-col gap-3">
          <h2 className={TITULO_SECAO}>O que vais fazer?</h2>
          <SeletorOcasiao onEscolher={escolherOcasiao} />
        </section>
      ) : elegiveis.length === 0 ? (
        <EmptyState
          simbolo="style"
          icone={OCASIAO_LABELS[ocasiao]}
          mensagem={`Nenhum outfit está marcado como ${OCASIAO_LABELS[ocasiao]}`}
          detalhe="Marca esta ocasião nos outfits que servem para ela — ou escolhe outra. Não te proponho um outfit de outra ocasião sem to dizer."
          acao={
            <div className="flex flex-col items-center gap-3">
              <Link to="/outfits" className={BOTAO_ACAO}>
                Ir para Outfits
              </Link>
              <button
                type="button"
                onClick={voltarAoSeletor}
                className={BOTAO_DISCRETO}
              >
                Escolher outra ocasião
              </button>
            </div>
          }
        />
      ) : proposta ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={voltarAoSeletor}
              className="btn-discreto inline-flex items-center gap-1"
            >
              <Simbolo nome="arrow_back" className="text-[14px]" />
              Mudar ocasião
            </button>
            {ranking.length > 1 && (
              <span className="micro">
                {pos + 1} / {ranking.length}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <h2 className={TITULO_SECAO}>Proposta para</h2>
            <EtiquetaOcasiao ocasiao={ocasiao} />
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
        </section>
      ) : null}
    </div>
  )
}
