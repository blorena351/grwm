import { useRef, useState } from 'react'
import { Simbolo } from '../../components/Simbolo'
import {
  ErroBackup,
  contagensAtuais,
  dataDaCopia,
  descreverContagens,
  exportarTudo,
  importarTudo,
  nomeDoFicheiro,
  resumoDoBackup,
  type Contagens,
  type ResumoBackup,
} from '../../lib/backup'

interface Confirmacao {
  ficheiro: File
  vaiEntrar: ResumoBackup
  vaiSair: Contagens
}

/** Um booleano em vez de um union de strings: qualquer literal que apareça na
    prop do `Simbolo` é lido como nome de ícone pelo `scripts/icones.test.mjs`. */
type Aviso = { erro: boolean; texto: string }

const mensagemDe = (erro: unknown) =>
  erro instanceof ErroBackup
    ? erro.message
    : 'Algo correu mal. Tenta outra vez.'

export function CopiaDeSeguranca() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null)

  async function guardar() {
    setAviso(null)
    setOcupado(true)
    try {
      const ficheiro = await exportarTudo()
      const url = URL.createObjectURL(ficheiro)
      const link = document.createElement('a')
      link.href = url
      link.download = nomeDoFicheiro()
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setAviso({
        erro: false,
        texto: `Cópia guardada com ${descreverContagens(await contagensAtuais())}.`,
      })
    } catch (erro) {
      setAviso({ erro: true, texto: mensagemDe(erro) })
    } finally {
      setOcupado(false)
    }
  }

  async function escolher(ficheiro: File) {
    setAviso(null)
    setConfirmacao(null)
    setOcupado(true)
    try {
      // Ler primeiro, importar só depois de o utilizador confirmar.
      const vaiEntrar = await resumoDoBackup(ficheiro)
      setConfirmacao({ ficheiro, vaiEntrar, vaiSair: await contagensAtuais() })
    } catch (erro) {
      setAviso({ erro: true, texto: mensagemDe(erro) })
    } finally {
      setOcupado(false)
    }
  }

  async function restaurar() {
    if (!confirmacao) return
    setOcupado(true)
    try {
      const resumo = await importarTudo(confirmacao.ficheiro)
      setConfirmacao(null)
      setAviso({
        erro: false,
        texto: `Restaurado: ${descreverContagens(resumo)}.`,
      })
    } catch (erro) {
      setConfirmacao(null)
      setAviso({ erro: true, texto: mensagemDe(erro) })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section className="flex flex-col gap-4 border-t border-line-2 pt-6">
      <h2 className="micro text-ink">Cópia de segurança</h2>

      <p className="text-[13px] leading-relaxed text-ink-2">
        Um ficheiro com tudo — peças, outfits, viagens, categorias e fotos.
        Guarda-o onde costumas guardar as tuas coisas.
      </p>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={ocupado}
          className="btn-primario"
        >
          <Simbolo nome="download" className="text-[18px]" />
          Guardar cópia
        </button>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={ocupado}
          className="btn-secundario"
        >
          <Simbolo nome="upload" className="text-[18px]" />
          Restaurar cópia
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const ficheiro = e.target.files?.[0]
            // Limpar o valor deixa escolher o mesmo ficheiro outra vez.
            e.target.value = ''
            if (ficheiro) void escolher(ficheiro)
          }}
        />
      </div>

      {/* Confirmação no próprio ecrã, em painel invertido — o mesmo padrão de
          apagar uma viagem. Restaurar substitui tudo: o utilizador tem de ver
          os números antes de decidir. */}
      {confirmacao && (
        <div className="flex flex-col gap-3 bg-ink p-4 text-bg">
          <p className="text-[14px] leading-5 font-semibold tracking-[0.1em] uppercase">
            Restaurar esta cópia?
          </p>
          <p className="text-[13px] leading-relaxed text-bg/70">
            Cópia de {dataDaCopia(confirmacao.vaiEntrar.exportadoEm)}.
          </p>

          <dl className="flex flex-col gap-2 border-y border-bg/30 py-3">
            <div className="flex flex-col gap-0.5">
              <dt className="text-[11px] font-semibold tracking-[0.1em] uppercase text-bg/60">
                Apaga deste dispositivo
              </dt>
              <dd className="text-[13px] leading-snug">
                {descreverContagens(confirmacao.vaiSair)}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-[11px] font-semibold tracking-[0.1em] uppercase text-bg/60">
                Importa da cópia
              </dt>
              <dd className="text-[13px] leading-snug">
                {descreverContagens(confirmacao.vaiEntrar)}
              </dd>
            </div>
          </dl>

          {/* As categorias criadas pelo utilizador também são apagadas e
              repostas pelas da cópia, mas não entram nas contagens acima
              (`Contagens` não as conta). Dizê-lo aqui é a diferença entre uma
              lista completa e uma lista que engana. */}
          <p className="text-[13px] leading-relaxed text-bg/70">
            Isto é um restauro, não uma junção: o que está aqui é substituído
            pelo que está na cópia — incluindo as categorias que criaste, que
            não entram nas contagens acima. Esta acção não pode ser desfeita.
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmacao(null)}
              disabled={ocupado}
              className="flex-1 border border-bg px-4 py-2.5 text-[14px] leading-5 font-semibold tracking-[0.1em] text-bg uppercase transition-colors hover:bg-bg hover:text-ink"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={restaurar}
              disabled={ocupado}
              className="flex-1 border border-bg bg-bg px-4 py-2.5 text-[14px] leading-5 font-semibold tracking-[0.1em] text-ink uppercase transition-colors hover:bg-transparent hover:text-bg"
            >
              Restaurar
            </button>
          </div>
        </div>
      )}

      {aviso && (
        <p
          role="status"
          className={`flex items-start gap-2 border p-3 text-[13px] leading-relaxed ${
            aviso.erro
              ? 'border-line bg-s-high text-ink'
              : 'border-line-2 bg-s text-ink-2'
          }`}
        >
          <Simbolo
            nome={aviso.erro ? 'close' : 'check_circle'}
            className="shrink-0 text-[18px]"
          />
          {aviso.texto}
        </p>
      )}
    </section>
  )
}
