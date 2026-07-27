import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { contagensAtuais, formatarBytes } from '../../lib/backup'

/** Espaço que este site ocupa no dispositivo, segundo o browser. `null`
    enquanto se espera; `undefined` se o browser não souber responder. */
function useEspaco() {
  const [espaco, setEspaco] = useState<StorageEstimate | null | undefined>(null)

  useEffect(() => {
    if (!navigator.storage?.estimate) {
      setEspaco(undefined)
      return
    }
    let vivo = true
    navigator.storage
      .estimate()
      .then((e) => vivo && setEspaco(e))
      .catch(() => vivo && setEspaco(undefined))
    return () => {
      vivo = false
    }
  }, [])

  return espaco
}

function Contagem({ n, label }: { n: number | undefined; label: string }) {
  return (
    <div className="flex flex-col gap-1 border border-line-2 px-3 py-4">
      <span className="text-[28px] leading-8 font-bold tracking-[-0.02em] text-ink">
        {n ?? '—'}
      </span>
      <span className="micro">{label}</span>
    </div>
  )
}

export function OsTeusDados() {
  const contagens = useLiveQuery(contagensAtuais)
  const espaco = useEspaco()

  return (
    <section className="flex flex-col gap-4">
      <h2 className="micro text-ink">Os teus dados</h2>

      <div className="grid grid-cols-3 gap-2">
        <Contagem n={contagens?.pecas} label="Peças" />
        <Contagem n={contagens?.outfits} label="Outfits" />
        <Contagem n={contagens?.viagens} label="Viagens" />
      </div>

      <p className="text-[13px] leading-relaxed text-ink-2">
        {espaco === null && 'A medir o espaço ocupado…'}
        {espaco === undefined &&
          'Este browser não diz quanto espaço a app está a ocupar.'}
        {espaco && (
          <>
            As fotos e os dados ocupam{' '}
            <span className="font-semibold text-ink">
              {formatarBytes(espaco.usage ?? 0)}
            </span>
            {espaco.quota
              ? ` dos ${formatarBytes(espaco.quota)} que o browser reserva a este site.`
              : ' neste dispositivo.'}
          </>
        )}
      </p>
    </section>
  )
}
