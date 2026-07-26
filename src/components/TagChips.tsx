import { useState } from 'react'
import { Simbolo } from './Simbolo'

interface Props {
  /** Universo de tags a mostrar (sugeridas + as já usadas). */
  tags: string[]
  selecionadas: string[]
  onToggle: (tag: string) => void
  /** Se definido, mostra o botão dashed "Adicionar" para tags livres. */
  onAdicionar?: (tag: string) => void
  className?: string
}

/** Chips selecionáveis: repouso com hairline, selecionado a tinta cheia. */
export function TagChips({
  tags,
  selecionadas,
  onToggle,
  onAdicionar,
  className = '',
}: Props) {
  const [aAdicionar, setAAdicionar] = useState(false)
  const [nova, setNova] = useState('')

  function confirmar() {
    const tag = nova.trim()
    if (tag) onAdicionar?.(tag)
    setNova('')
    setAAdicionar(false)
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((tag) => {
        const ativa = selecionadas.includes(tag)
        return (
          <button
            key={tag}
            type="button"
            onClick={() => onToggle(tag)}
            aria-pressed={ativa}
            className={`micro border px-3 py-1.5 transition-colors ${
              ativa
                ? 'border-ink bg-ink text-bg'
                : 'border-line-2 text-ink-2 hover:border-line hover:text-ink'
            }`}
          >
            {tag}
          </button>
        )
      })}

      {onAdicionar &&
        (aAdicionar ? (
          <span className="flex items-center gap-1 border border-dashed border-line px-2 py-1">
            <input
              autoFocus
              value={nova}
              onChange={(e) => setNova(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  confirmar()
                }
                if (e.key === 'Escape') setAAdicionar(false)
              }}
              onBlur={confirmar}
              aria-label="Nova tag"
              placeholder="NOVA TAG"
              className="w-28 bg-transparent text-[12px] tracking-[0.05em] text-ink uppercase focus:outline-none"
            />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setAAdicionar(true)}
            className="micro flex items-center gap-1 border border-dashed border-line px-3 py-1.5 text-ink transition-colors hover:bg-ink hover:text-bg"
          >
            <Simbolo nome="add" className="text-[14px]" />
            Adicionar
          </button>
        ))}
    </div>
  )
}
