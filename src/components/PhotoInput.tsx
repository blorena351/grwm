import { useId, useState } from 'react'
import { compressPhoto, usePhotoUrl } from '../services/photos'
import { Simbolo } from './Simbolo'

interface Props {
  /** Foto já existente (modo edição). */
  valor?: Blob | null
  /** Recebe o Blob JPEG já comprimido. */
  onChange: (foto: Blob) => void
  label?: string
}

export function PhotoInput({ valor, onChange, label = 'Foto' }: Props) {
  const id = useId()
  const [aProcessar, setAProcessar] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const url = usePhotoUrl(valor)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite reescolher o mesmo ficheiro
    if (!file) return

    setErro(null)
    setAProcessar(true)
    try {
      onChange(await compressPhoto(file))
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível ler a foto.')
    } finally {
      setAProcessar(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="micro">
        {label}
      </label>

      <label
        htmlFor={id}
        className="flex aspect-[3/4] w-full cursor-pointer items-center justify-center overflow-hidden border border-dashed border-line bg-bg transition-colors active:bg-s-low"
      >
        {/* `object-contain`: fotos de corpo inteiro têm de aparecer inteiras.
            A cores — no formulário a cor é informação. */}
        {url ? (
          <img
            src={url}
            alt="Pré-visualização"
            className="h-full w-full bg-s-low object-contain"
          />
        ) : (
          <span className="flex flex-col items-center gap-3 px-4 text-center">
            <Simbolo nome="add_a_photo" className="text-[32px] text-ink" />
            <span className="micro">
              {aProcessar ? 'A processar…' : 'Toque para carregar foto'}
            </span>
          </span>
        )}
      </label>

      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="sr-only"
      />

      {url && !aProcessar && (
        <label htmlFor={id} className="btn-discreto cursor-pointer self-start">
          Trocar foto
        </label>
      )}

      {erro && <p className="micro text-ink">{erro}</p>}
    </div>
  )
}
