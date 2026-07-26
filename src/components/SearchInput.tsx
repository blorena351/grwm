import { useId } from 'react'
import { Simbolo } from './Simbolo'

interface Props {
  valor: string
  onChange: (valor: string) => void
  /** Mostrado em maiúsculas, como todas as labels da v2. */
  placeholder?: string
  className?: string
}

/** Campo de pesquisa: ícone + border-bottom, sem caixa. */
export function SearchInput({
  valor,
  onChange,
  placeholder = 'Pesquisar',
  className = '',
}: Props) {
  const id = useId()

  return (
    <div
      className={`flex items-center gap-2 border-b border-line-2 py-2 transition-colors focus-within:border-line ${className}`}
    >
      <Simbolo nome="search" className="shrink-0 text-[20px] text-ink-2" />
      <input
        id={id}
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder.toUpperCase()}
        className="w-full bg-transparent py-1 text-[14px] tracking-[0.06em] text-ink uppercase focus:outline-none placeholder:tracking-[0.1em]"
      />
      {valor && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Limpar pesquisa"
          className="shrink-0 text-ink-2 transition-colors hover:text-ink"
        >
          <Simbolo nome="close" className="text-[18px]" />
        </button>
      )}
    </div>
  )
}
