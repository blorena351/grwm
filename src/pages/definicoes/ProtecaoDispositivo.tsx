import { useEffect, useState } from 'react'
import { Simbolo } from '../../components/Simbolo'

type Estado = 'a-verificar' | 'protegido' | 'desprotegido' | 'indisponivel'

export function ProtecaoDispositivo() {
  const [estado, setEstado] = useState<Estado>('a-verificar')
  const [recusado, setRecusado] = useState(false)

  // Só se pergunta o estado. Pedir `persist()` no arranque abre um pedido de
  // permissão do nada no Firefox — só por acção explícita, no botão abaixo.
  useEffect(() => {
    if (!navigator.storage?.persist || !navigator.storage?.persisted) {
      setEstado('indisponivel')
      return
    }
    let vivo = true
    navigator.storage
      .persisted()
      .then((sim) => vivo && setEstado(sim ? 'protegido' : 'desprotegido'))
      .catch(() => vivo && setEstado('indisponivel'))
    return () => {
      vivo = false
    }
  }, [])

  async function proteger() {
    setRecusado(false)
    try {
      const sim = await navigator.storage.persist()
      setEstado(sim ? 'protegido' : 'desprotegido')
      setRecusado(!sim)
    } catch {
      setEstado('indisponivel')
    }
  }

  return (
    <section className="flex flex-col gap-4 border-t border-line-2 pt-6">
      <h2 className="micro text-ink">Proteção neste dispositivo</h2>

      {estado === 'a-verificar' && (
        <p className="text-[13px] leading-relaxed text-ink-2">A verificar…</p>
      )}

      {estado === 'indisponivel' && (
        <p className="text-[13px] leading-relaxed text-ink-2">
          Este browser não deixa marcar os dados como permanentes. A cópia de
          segurança acima é a rede que te resta.
        </p>
      )}

      {estado === 'protegido' && (
        <p className="flex items-start gap-2 border border-line-2 bg-s p-3 text-[13px] leading-relaxed text-ink-2">
          <Simbolo nome="check_circle" className="shrink-0 text-[18px] text-ink" />
          Os dados estão marcados como permanentes. O browser não os apaga
          sozinho para libertar espaço — mas apaga-os se fores tu a limpar os
          dados do site.
        </p>
      )}

      {estado === 'desprotegido' && (
        <>
          <p className="text-[13px] leading-relaxed text-ink-2">
            Os dados ainda não estão marcados como permanentes: se o
            dispositivo ficar sem espaço, o browser pode deitá-los fora.
          </p>
          <button type="button" onClick={proteger} className="btn-primario">
            <Simbolo nome="lock" className="text-[18px]" />
            Proteger dados
          </button>
          {recusado && (
            <p role="status" className="text-[13px] leading-relaxed text-ink-2">
              O browser não aceitou o pedido. Costuma aceitar depois de usares
              a app algumas vezes ou de a adicionares ao ecrã principal.
            </p>
          )}
        </>
      )}

      <div className="border-l-[3px] border-ink pl-4">
        <p className="text-[13px] leading-relaxed text-ink-2">
          Não há conta nem servidor: tudo o que a app sabe está guardado neste
          browser, neste dispositivo. Limpar os dados de navegação apaga o
          catálogo inteiro, fotos incluídas. No iPhone, adicionar a app ao ecrã
          principal evita que o Safari deite fora o storage de sites que não
          abres há uma semana.
        </p>
      </div>
    </section>
  )
}
