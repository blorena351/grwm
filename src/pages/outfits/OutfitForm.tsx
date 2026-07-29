import { useState } from 'react'
import { Chip } from '../../components/Chip'
import { PhotoInput } from '../../components/PhotoInput'
import {
  OCASIAO_LABELS,
  OCASIOES,
  type Ocasiao,
  type Outfit,
  type Peca,
} from '../../types'
import { PecaPicker } from './PecaPicker'

// Type alias (e não interface) para o TypeScript lhe inferir index signature
// implícita — é o que o `UpdateSpec` do Dexie exige nos keypaths de arrays.
export type DadosOutfit = {
  foto: Blob
  nome: string
  pecaIds: number[]
  ocasioes: Ocasiao[]
}

interface Props {
  /** Preenchido em modo de edição. */
  outfit?: Outfit
  /** Catálogo completo, para o picker. */
  pecas: Peca[]
  onGuardar: (dados: DadosOutfit) => void
  onCancelar: () => void
}

export function OutfitForm({ outfit, pecas, onGuardar, onCancelar }: Props) {
  const aEditar = outfit !== undefined

  const [foto, setFoto] = useState<Blob | null>(outfit?.foto ?? null)
  const [nome, setNome] = useState(outfit?.nome ?? '')
  const [pecaIds, setPecaIds] = useState<number[]>(outfit?.pecaIds ?? [])
  const [ocasioes, setOcasioes] = useState<Ocasiao[]>(outfit?.ocasioes ?? [])

  const podeGuardar = Boolean(foto) && nome.trim() !== '' && pecaIds.length > 0

  function alternarPeca(id: number) {
    setPecaIds((atuais) =>
      atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id],
    )
  }

  function alternarOcasiao(ocasiao: Ocasiao) {
    setOcasioes((atuais) =>
      atuais.includes(ocasiao)
        ? atuais.filter((o) => o !== ocasiao)
        : [...atuais, ocasiao],
    )
  }

  function submeter(e: React.FormEvent) {
    e.preventDefault()
    if (!foto || !podeGuardar) return
    // Guarda pela ordem canónica das ocasiões, não pela ordem dos toques.
    onGuardar({
      foto,
      nome: nome.trim(),
      pecaIds,
      ocasioes: OCASIOES.filter((o) => ocasioes.includes(o)),
    })
  }

  return (
    <form onSubmit={submeter} className="flex flex-col gap-6">
      <header className="flex items-end justify-between gap-3 border-b border-line-2 pb-5">
        <h1 className="titulo-pagina">
          {aEditar ? 'Editar outfit' : 'Novo outfit'}
        </h1>
        <button type="button" onClick={onCancelar} className="btn-discreto">
          Cancelar
        </button>
      </header>

      <PhotoInput
        valor={foto}
        onChange={setFoto}
        label="Foto do conjunto vestido"
      />

      <label className="flex flex-col gap-2">
        <span className="micro">Nome</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex. Camisa azul + ganga"
          className="campo"
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="micro mb-2">Ocasiões</legend>
        <div className="flex flex-wrap gap-2">
          {OCASIOES.map((ocasiao) => (
            <Chip
              key={ocasiao}
              label={OCASIAO_LABELS[ocasiao]}
              selecionado={ocasioes.includes(ocasiao)}
              onClick={() => alternarOcasiao(ocasiao)}
            />
          ))}
        </div>
        {/* Deixar vazio é uma escolha legítima, não um erro por corrigir. */}
        <p className="text-[12px] leading-4 text-ink-2">
          {ocasioes.length === 0
            ? 'Sem ocasião marcada, este outfit é sugerido para todas.'
            : 'Este outfit só é sugerido para as ocasiões marcadas.'}
        </p>
      </fieldset>

      <PecaPicker
        pecas={pecas}
        selecionados={pecaIds}
        onToggle={alternarPeca}
      />

      <button type="submit" disabled={!podeGuardar} className="btn-primario">
        {aEditar ? 'Guardar alterações' : 'Criar outfit'}
      </button>
      {!podeGuardar && (
        <p className="-mt-4 text-center text-[12px] text-ink-2">
          Precisa de foto, nome e pelo menos uma peça.
        </p>
      )}
    </form>
  )
}
